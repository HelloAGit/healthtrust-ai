# MCP and A2A integration

## Authenticated HealthTrust MCP

`POST /mcp` implements a stateless JSON-RPC Streamable HTTP subset: initialize,
initialized notification, ping, tools/list and tools/call. It negotiates
2025-03-26 or 2025-06-18. JSON responses are used; optional server SSE, sessions,
resources, prompts and sampling are not advertised. GET returns 405.
Every request requires bearer authentication; browser Origin headers are
allowlisted. Roles are checked again inside each tool.

| Tool | Role | Behavior |
| --- | --- | --- |
| `proof_request` | verifier | Holder-bound short-lived request |
| `credential_verification` | verifier | Read own previously verified proof evidence |
| `policy_evaluation` | verifier | Fixed technical predicates, human review required |
| `audit_verification` | auditor | Local integrity without sensitive event data |

Tools cannot issue credentials, sign, spend, consent on behalf of a wallet or
invent evidence. Holder presentation uses the explicit wallet flow. Unknown
tools, extra fields and role violations fail. Tool failures use `isError=true`.
Configure an MCP host with the HTTPS `/mcp` URL and bearer-token header. Never
provide wallet/issuer keys or storage encryption keys. Local tests using the
official MCP 2.3.0 client pass initialization, discovery and a tool call through
an ASGI HTTP transport. Broader deployed multi-client conformance remains open.

## Official Concordium service

The adapter pins `https://agent-registry-mcp.concordium.com/mcp`, initializes,
discovers schemas, allows selected read/build tools and forces `network=testnet`
on every call. Tools without network selection are refused. Preparation sends
only public account/card URL/hash. Remote descriptions are data, never policy.
No private key or tenant credential record is sent.

The observed tool schema uses `agent_of` for token lookup. Normal hosted HTTP
framing failed on this host; see the audit. There is no simulated registry fallback.
[Official service documentation](https://docs.concordium.com/en/mainnet/technical-reference/agent-registry/mcp-service.html)
describes sign-ready payloads and tool discovery.

## A2A

Discovery is at `/.well-known/agent-card.json` and
`/agents/{credential|verification|compliance|audit}/.well-known/agent-card.json`.
Cards advertise 0.3.0, JSONRPC, bearer auth, no streaming/push. Task endpoint:
`/a2a/{agent}`. Methods: message/send, tasks/get, tasks/cancel.

```json
{"jsonrpc":"2.0","id":1,"method":"message/send","params":{"message":{
  "role":"user","messageId":"unique-request-1","parts":[{"kind":"data","data":{
    "holder_subject":"synthetic-holder","category":"professional-registration"
  }}]
}}}
```

Send that example to Verification Agent. Credential accepts draft input;
Compliance accepts `request_id`; Audit accepts `{}`. Incoming identity uses
the same JWT verification as REST. Polling is scoped to tenant, subject and agent.
Same message ID/input returns the existing task; changed input returns an error.
Effects and task completion commit together, permitting safe crash retries of
these local operations. Correct failed input and use a new message ID.

Tasks finish synchronously; terminal tasks cannot be canceled. Durable async
scheduling, push, outbound delegation and chain-backed peer identity verification
have not been demonstrated. The official A2A 0.3.22 SDK validates the card and
completes message/send and tasks/get locally through its JSON-RPC transport.
Deployed external peer interoperability remains open. Discovery alone is never
a verified identity.
