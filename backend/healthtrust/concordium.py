"""Concordium Testnet adapters. No private keys are accepted by these APIs."""
import json
import ssl
import uuid
import httpx
from fastapi import HTTPException

MCP_URL = "https://agent-registry-mcp.concordium.com/mcp"
VERIFIER_URL = "https://web3id-verifier.testnet.concordium.com/v0/verify"


class Concordium:
    def __init__(self, config):
        self.config = config

    def enabled(self):
        if not self.config.live_enabled:
            raise HTTPException(503, "Live Testnet calls disabled; no simulated verification fallback")

    def http(self, method, url, body=None):
        self.enabled()
        try:
            with httpx.Client(timeout=20, verify=ssl.create_default_context(), follow_redirects=False) as client:
                response = client.request(method, url, json=body)
                if response.status_code in {400, 404, 409}:
                    raise HTTPException(400, "Concordium rejected the request")
                response.raise_for_status()
                if len(response.content) > 500_000:
                    raise ValueError("Oversize response")
                return response.json()
        except (httpx.HTTPError, ValueError) as exc:
            raise HTTPException(503, "Concordium service unavailable; operation is unconfirmed") from exc

    def verify(self, presentation):
        return self.http("POST", VERIFIER_URL, presentation)

    def issue(self, request):
        if not self.config.issuer_url:
            raise HTTPException(503, "Operator-managed issuer service is not configured")
        return self.http("POST", self.config.issuer_url.rstrip("/") + "/v0/issue", request)

    def status(self, hash):
        if not self.config.issuer_url:
            raise HTTPException(503, "Operator-managed issuer service is not configured")
        return self.http("GET", self.config.issuer_url.rstrip("/") + "/v0/status/" + hash)

    @staticmethod
    def rpc(client, method, params, session_id=None):
        id = str(uuid.uuid4())
        headers = {"Accept": "application/json, text/event-stream", "MCP-Protocol-Version": "2025-03-26"}
        if session_id:
            headers["Mcp-Session-Id"] = session_id
        with client.stream("POST", MCP_URL, headers=headers,
                json={"jsonrpc": "2.0", "id": id, "method": method, "params": params}) as response:
            response.raise_for_status()
            session_id = response.headers.get("mcp-session-id", session_id)
            if "text/event-stream" in response.headers.get("content-type", ""):
                size = 0
                for line in response.iter_lines():
                    size += len(line)
                    if size > 1_000_000:
                        raise ValueError("Oversize MCP response")
                    if line.startswith("data:"):
                        value = json.loads(line[5:])
                        if value.get("id") == id:
                            break
                else:
                    raise ValueError("No MCP result")
            else:
                value = json.loads(response.read())
            if "error" in value:
                raise ValueError("MCP error")
            return value["result"], session_id

    def registry(self, tool=None, args=None):
        self.enabled()
        allowed = {"network_status", "contract_info", "agent_registry_capabilities", "build_register",
                   "agent_of", "is_active", "verify_agent_card", "agents_by_owner"}
        if tool and tool not in allowed:
            raise HTTPException(403, "Registry tool not allowed")
        try:
            with httpx.Client(timeout=20, verify=ssl.create_default_context(), follow_redirects=False) as client:
                _, sid = self.rpc(client, "initialize", {"protocolVersion": "2025-03-26",
                    "capabilities": {}, "clientInfo": {"name": "HealthTrust", "version": "0.2.0"}})
                client.post(MCP_URL, headers={"Accept": "application/json, text/event-stream",
                    **({"Mcp-Session-Id": sid} if sid else {})},
                    json={"jsonrpc": "2.0", "method": "notifications/initialized"})
                discovered, sid = self.rpc(client, "tools/list", {}, sid)
                schemas = {x["name"]: x for x in discovered["tools"] if x["name"] in allowed}
                if not tool:
                    return {"network": "testnet", "source": MCP_URL, "tools": list(schemas.values())}
                schema = schemas[tool]["inputSchema"]
                # Never depend on a hosted server's default network.
                if "network" not in schema.get("properties", {}):
                    raise ValueError("Tool cannot explicitly select Testnet")
                arguments = {**(args or {}), "network": "testnet"}
                result, _ = self.rpc(client, "tools/call", {"name": tool, "arguments": arguments}, sid)
                if result.get("isError"):
                    raise ValueError("Registry rejected operation")
                return {"network": "testnet", "source": MCP_URL, "tool": tool, "result": result,
                        "notice": "Tool result is evidence, not transaction finality or a verification badge."}
        except (httpx.HTTPError, ValueError, KeyError, TypeError) as exc:
            raise HTTPException(503, "Registry unavailable or schema incompatible; no registration claimed") from exc

    def transaction(self, hash):
        return self.http("GET", self.config.chain_reader_url.rstrip("/") + "/" + hash)

    @staticmethod
    def tool_data(envelope):
        result = envelope["result"]
        if "structuredContent" in result:
            return result["structuredContent"]
        texts = [x["text"] for x in result.get("content", []) if x.get("type") == "text"]
        if len(texts) != 1:
            raise HTTPException(502, "Ambiguous registry evidence")
        try:
            return json.loads(texts[0])
        except ValueError:
            raise HTTPException(502, "Invalid registry evidence")
