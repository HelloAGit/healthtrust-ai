# Live Anthropic explanations

Agent Playground includes an optional, authenticated Claude explanation panel
for the Credential, Verification, Compliance and Audit agents. It operates
independently of the FastAPI credential service. It explains **fixed synthetic
scenarios**, not the user's stored records or actual task results. Existing
deterministic policy, cryptographic verification and Testnet gates are unchanged.

## Configure securely

In the existing Vercel project's Settings → Environment Variables, select
**Production** and add:

| Variable | Type | Value |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | Secret | Your Anthropic API key |
| `AI_EXPLANATIONS_ACCESS_TOKEN` | Secret | A separate random token of at least 32 characters, generated in your password manager |
| `ENABLE_ANTHROPIC_EXPLANATIONS` | Config | `true` |
| `ANTHROPIC_MODEL` | Config | `claude-haiku-5-5` (default) |

Never paste either secret into chat, Git, public environment variables or the
API-key field of a browser application. Only the separate explanation access
token is entered in this app's password field; it grants access solely to this
curated explanation endpoint. Keep it private and rotate it in Vercel if shared.
Use separate secrets for Preview if needed. Redeploy after saving the variables.
For local development, set these in ignored `frontend/.env.local`.

Default model availability was checked against the official
[Haiku 5.5 documentation](https://platform.claude.com/docs/en/models/haiku-5-5/overview).
The operator may instead select `claude-haiku-4-5` or its pinned snapshot
`claude-haiku-4-5-20251001`; other model IDs fail closed. Model access and billing
must be enabled in the Anthropic account.

## Demonstrate and verify

Select **Workspace mode → Live Testnet**, then open Agent Playground. The
default Synthetic demo has static explanations that do not call Anthropic.
Configuration readiness says **connection
not yet tested**; it does not assert a successful API call. Select an agent and
scenario, enter your explanation access token and click Generate live
explanation. Only a successful provider response produces the Anthropic response
panel, labelled advisory only, with the returned model ID and token usage.

`GET /api/ai/explain` exposes readiness booleans, not secrets or provider health.
`POST /api/ai/explain` requires the dedicated bearer token and accepts exactly
`{ "agent": "verification", "scenario": "no-proof" }` or another listed choice.
Free text, records, credentials, wallet addresses and extra fields are rejected.
No API tokens or keys appear in the model prompt. The provider key authenticates
only the server-to-Anthropic HTTPS request using the official AI SDK provider.

The model has no tools or access to the database, wallet, MCP, A2A or payments.
Output is rendered as plain text and never parsed into permissions, policy or
verification outcomes. Changing the agent, scenario or token clears old text.

## Limits and failure behaviour

Requests are limited to 1,024 bytes. Generation has a 512-token output ceiling,
a 20-second timeout and no retries. A per-instance limiter allows one concurrent
call, at least ten seconds between attempts and at most thirty attempts per hour.
This memory-based limit resets on cold starts and is **not a global spending
cap** across serverless instances. Configure an Anthropic workspace spend limit
and provider rate limits; do not make the owner access token public. A shared
quota store and per-user identity remain prerequisites for a multi-user rollout.

Missing settings return 503; bad authentication 401; wrong origins 403; invalid
scenario or extra fields 400; oversized bodies 413; rate limits 429; provider
errors/timeouts 502. No raw provider error, request headers or secrets are logged
or returned. Failed inference never produces verification success.

Unit tests inject a completion stub; browser tests mock successful provider
responses and force inference off in their local server. These establish the
boundaries, not live Anthropic connectivity. Record a genuine model response
only after secrets are configured. This feature does not complete live Web3 ID,
ZK, registry or audit acceptance.
