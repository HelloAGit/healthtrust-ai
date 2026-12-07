"""Four deterministic agents. Remote text never becomes executable policy."""
from .store import canonical

AGENTS = {
    "credential": ("Credential Agent", "Draft and issue synthetic Web3 ID credentials", "credential.draft"),
    "verification": ("Verification Agent", "Request and cryptographically verify wallet presentations", "proof.request"),
    "compliance": ("Compliance Agent", "Evaluate fixed technical predicates; human review required", "policy.evaluate"),
    "audit": ("Audit Agent", "Verify local randomized commitments without disclosing records", "audit.verify"),
}


def card(config, agent):
    name, description, skill = AGENTS[agent]
    return {"protocolVersion": "0.3.0", "name": name, "description": description,
        "url": f"{config.public_url}/a2a/{agent}", "preferredTransport": "JSONRPC", "version": "0.2.0",
        "capabilities": {"streaming": False, "pushNotifications": False},
        "securitySchemes": {"bearer": {"type": "http", "scheme": "bearer", "bearerFormat": "JWT"}},
        "security": [{"bearer": []}], "defaultInputModes": ["application/json"],
        "defaultOutputModes": ["application/json"],
        "skills": [{"id": skill, "name": name, "description": description, "tags": ["synthetic", "healthtrust"]}]}


def registry_card(config, agent):
    # ERC-8004 registration document references the separate A2A discovery card.
    name, description, _ = AGENTS[agent]
    return {"type": "https://eips.ethereum.org/EIPS/eip-8004#registration-v1", "name": name,
        "description": description, "services": [
            {"name": "A2A", "endpoint": f"{config.public_url}/agents/{agent}/.well-known/agent-card.json", "version": "0.3.0"},
            {"name": "MCP", "endpoint": f"{config.public_url}/mcp", "version": "2025-03-26"}],
        "active": False, "registrations": [], "supportedTrust": [],
        "healthtrust": {"network": "testnet", "registrationStatus": "unregistered", "syntheticOnly": True}}


def card_bytes(config, agent):
    return canonical(registry_card(config, agent))
