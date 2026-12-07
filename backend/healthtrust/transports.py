"""Stateless MCP Streamable HTTP subset and A2A 0.3 JSON-RPC task transport."""
import json
import time
import uuid
from fastapi import Depends, HTTPException, Request
from fastapi.responses import JSONResponse, Response
from pydantic import ValidationError
from .agents import AGENTS
from .models import DraftInput, ProofInput, PolicyInput
from .store import canonical, digest

TOOLS = [
    {"name": "credential_verification", "description": "Read evidence status for a previously wallet-consented proof. Cannot create verification evidence.",
     "inputSchema": PolicyInput.model_json_schema()},
    {"name": "proof_request", "description": "Create a synthetic Testnet proof request. Holder must separately consent in wallet.",
     "inputSchema": ProofInput.model_json_schema()},
    {"name": "policy_evaluation", "description": "Evaluate fixed technical predicates. Always requires human workforce review.",
     "inputSchema": PolicyInput.model_json_schema()},
    {"name": "audit_verification", "description": "Check local audit commitments; does not claim on-chain finality.",
     "inputSchema": {"type": "object", "properties": {}, "additionalProperties": False}},
]


def install_transports(app, principal, session):
    def execute(s, p, name, args):
        service, store = app.state.services, app.state.store
        if name == "proof_request":
            return service.request(s, p, ProofInput.model_validate(args))
        if name == "credential_draft":
            return service.draft(s, p, DraftInput.model_validate(args))
        if name in {"policy_evaluation", "credential_verification"}:
            id = PolicyInput.model_validate(args).request_id
            if name == "policy_evaluation":
                return service.policy(s, p, id)
            p.require("verifier")
            _, value = store.get(s, p, "request", id)
            if value["verifier_subject"] != p.subject:
                raise HTTPException(404, "Record not found")
            return {"verified": value["state"] == "verified", "state": value["state"],
                    "evidence": value.get("evidence"), "fresh": value["expires_at"] > time.time()}
        if name == "audit_verification":
            p.require("auditor")
            if args: raise ValueError("No arguments accepted")
            return store.verify_audit(s, p)
        raise HTTPException(404, "Unknown tool")

    def rpc_error(id, code, message):
        return {"jsonrpc": "2.0", "id": id, "error": {"code": code, "message": message}}

    @app.post("/mcp")
    def mcp(body: dict, request: Request, p=Depends(principal), s=Depends(session)):
        if request.headers.get("origin") not in {None, app.state.config.origin}:
            raise HTTPException(403, "Untrusted origin")
        id, method = body.get("id"), body.get("method")
        if body.get("jsonrpc") != "2.0": return rpc_error(id, -32600, "Invalid Request")
        if not isinstance(body.get("params", {}), dict): return rpc_error(id, -32602, "Invalid params")
        if method == "notifications/initialized": return Response(status_code=202)
        if method == "initialize":
            version = body.get("params", {}).get("protocolVersion", "2025-03-26")
            result = {"protocolVersion": version if version in {"2025-03-26", "2025-06-18"} else "2025-03-26",
                "capabilities": {"tools": {"listChanged": False}},
                "serverInfo": {"name": "HealthTrust", "version": "0.2.0"},
                "instructions": "Synthetic only. Tool results cannot authorize hiring or clinical decisions."}
        elif method == "ping": result = {}
        elif method == "tools/list": result = {"tools": TOOLS}
        elif method == "tools/call":
            try:
                params = body.get("params", {})
                if params.get("name") not in {x["name"] for x in TOOLS}:
                    return rpc_error(id, -32602, "Unknown tool")
                data = execute(s, p, params["name"], params.get("arguments", {}))
                s.commit()
                result = {"content": [{"type": "text", "text": json.dumps(data)}], "isError": False}
            except (HTTPException, ValidationError, ValueError, TypeError) as exc:
                s.rollback()
                status = exc.status_code if isinstance(exc, HTTPException) else 422
                app.state.store.audit(s, p, "mcp.tool-denied", "mcp", str(status)); s.commit()
                result = {"content": [{"type": "text", "text": f"Tool failed ({status}); no verification or decision granted"}], "isError": True}
        else: return rpc_error(id, -32601, "Method not found")
        return {"jsonrpc": "2.0", "id": id, "result": result}

    @app.get("/mcp")
    def mcp_no_sse(p=Depends(principal)):
        return Response(status_code=405, headers={"Allow": "POST"})

    @app.post("/a2a/{agent}")
    def a2a(agent: str, body: dict, p=Depends(principal), s=Depends(session)):
        if agent not in AGENTS: raise HTTPException(404, "Unknown agent")
        id, method, params = body.get("id"), body.get("method"), body.get("params", {})
        if body.get("jsonrpc") != "2.0" or not isinstance(params, dict):
            return rpc_error(id, -32600, "Invalid Request")
        store = app.state.store
        try:
            if method in {"tasks/get", "tasks/cancel"}:
                row, task = store.get(s, p, "task", params["id"])
                if task["owner"] != p.subject or task["agent"] != agent:
                    raise HTTPException(404, "Task not found")
                if method == "tasks/cancel":
                    if task["task"]["status"]["state"] in {"completed", "failed", "canceled"}:
                        return rpc_error(id, -32002, "Task not cancelable")
                    task["task"]["status"] = {"state": "canceled"}
                    store.change(s, row, task); s.commit()
                return {"jsonrpc": "2.0", "id": id, "result": task["task"]}
            if method != "message/send": return rpc_error(id, -32601, "Method not found")
            message = params["message"]
            if message.get("role") != "user" or not isinstance(message.get("messageId"), str) or not 1 <= len(message["messageId"]) <= 100:
                raise ValueError("Invalid message")
            parts = message["parts"]
            if len(parts) != 1 or parts[0].get("kind") != "data":
                raise ValueError("Exactly one structured data part required; instructions in text are never executed")
            args = parts[0]["data"]
            task_id = digest({"subject": p.subject, "agent": agent, "messageId": message["messageId"]})
            body_hash = digest(args)
            try:
                row, task = store.get(s, p, "task", task_id)
                if task["input_hash"] != body_hash: raise HTTPException(409, "Idempotency key conflict")
                return {"jsonrpc": "2.0", "id": id, "result": task["task"]}
            except HTTPException as exc:
                if exc.status_code != 404: raise
            task = {"id": task_id, "contextId": str(uuid.uuid4()), "kind": "task", "status": {"state": "submitted"}}
            record = {"owner": p.subject, "agent": agent, "input_hash": body_hash, "task": task}
            store.put(s, p, "task", record, task_id)
            # Task and side effects commit together; a crash rolls both back, allowing safe retry.
            try:
                operation = {"credential": "credential_draft", "verification": "proof_request",
                    "compliance": "policy_evaluation", "audit": "audit_verification"}[agent]
                result = execute(s, p, operation, args)
                task["status"] = {"state": "completed"}
                task["artifacts"] = [{"artifactId": str(uuid.uuid4()), "parts": [{"kind": "data", "data": result}]}]
            except (HTTPException, ValidationError, ValueError, TypeError):
                s.rollback()
                task["status"] = {"state": "failed", "message": {"kind": "message", "role": "agent",
                    "messageId": str(uuid.uuid4()), "parts": [{"kind": "text", "text": "Task rejected by deterministic authorization or validation. Correct input and use a new messageId."}]}}
                store.put(s, p, "task", record, task_id)
            row, _ = store.get(s, p, "task", task_id)
            store.change(s, row, record)
            store.audit(s, p, "a2a.task", task_id, task["status"]["state"]); s.commit()
            return {"jsonrpc": "2.0", "id": id, "result": task}
        except (HTTPException, ValidationError, KeyError, ValueError, TypeError) as exc:
            s.rollback()
            code = -32001 if isinstance(exc, HTTPException) and exc.status_code == 404 else -32602
            return rpc_error(id, code, "Task unavailable or invalid structured request")
