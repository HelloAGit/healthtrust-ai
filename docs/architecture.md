# Architecture

## Optional read-only demo wallet connection

The default dashboard can connect a visitor's real Testnet account separately
from its synthetic model. It lazily detects the official provider on click and
uses `requestAccounts()`. It checks Testnet before and after approval and after
reading the selected account. Only checksum-valid wallet-approved addresses
can be selected. This read-only connector does not require the configured
operator account and grants no authentication or ownership proof.

Account/network/disconnect events invalidate the display. Cancellation, timeout
and unmount invalidate late replies and listeners are removed. Public addresses
stay in component memory; they are not sent to the app API or Anthropic. No
balance query, signing, proof or transaction call is made. Local clearing does
not revoke the extension's saved Connected sites permission. Live credential,
operator and evidence gates remain separate. See [wallet demo guide](live-wallet-demo.md).

```mermaid
flowchart LR
  U[Human] --> UI[Next.js dashboard]
  UI --> W[Testnet wallet]
  UI --> API[FastAPI]
  API --> DB[(Encrypted PostgreSQL)]
  API --> Issuer[Private Web3 ID issuer]
  API --> Verifier[Official cryptographic verifier]
  API --> MCP[Official registry MCP]
  API --> Reader[Read-only Next.js chain endpoint]
  Reader --> Node[Testnet gRPC node]
  W --> Node
  API --> Agents[Four deterministic agents / MCP / A2A]
```

`api.py` composes authentication, storage, services and transports. `services.py`
enforces protocol rules independently of the transport. `concordium.py` owns
fixed external endpoints and explicit Testnet selection. `store.py` encrypts
JSON with Fernet authenticated encryption and binds tenant/kind/id inside the
ciphertext. Composite keys and scoped queries isolate tenants; atomic version
comparison protects transitions.

Credential Agent drafts synthetic credentials. Verification Agent requests and
verifies wallet presentations. Compliance Agent evaluates fixed technical
predicates and requires human review. Audit Agent checks commitments. These
are narrow deterministic services, not four autonomous LLMs. Remote descriptions
and model text cannot become executable policy.

Wallet secrets and proof generation remain in the extension. The private
official issuer service separately controls issuer signing/account keys.
Neither FastAPI nor hosted MCP accepts private keys. Issuer responses containing
randomness go directly to the wallet and are not persisted or logged.

PostgreSQL is the target transactional store; SQLite supports local work.
`platform_records` holds encrypted drafts, requests, task artifacts, registry
observations and audit records. Tenant, ID, kind and version remain visible
operational metadata. Alembic migrations do not touch the legacy demo tables.

A2A effects and task completion commit together; same message ID/input returns
the existing task. Issuance reserves state before submitting a non-idempotent
external transaction; uncertain outcomes require reconciliation, never auto-retry.

Remaining limits: no distributed limiter, tenant KMS keys, database RLS,
background reconciliation, retention job or external immutable checkpoint.
No production readiness or regulatory certification is implied.

## Optional Anthropic explanation boundary

The Next.js `/api/ai/explain` handler provides an independent advisory layer in
Agent Playground. A separate bearer secret authorizes only fixed synthetic
scenario explanations. It cannot read tenant records, call the FastAPI agents,
invoke tools, reach wallets or update deterministic outcomes. Anthropic sees
only server-defined synthetic facts and the chosen agent role. The API key is
used only in the server-to-provider authentication header. See
[configuration and limits](anthropic-explanations.md). Live Testnet remains gated.

## Isolated dashboard demo mode

The page-level mode selector mounts either DemoWorkspace or the original live
dashboard. DashboardDemo holds only fixed fictional records in per-component
memory. It has no fetch, wallet, MCP, A2A or model dependency. The mode selector
is disabled during a live operation. Unmounting discards demo records, role
profiles, consent and receipts, and live token fields are not shared across modes.

Demo analytics use an explicit browser-demo source label. Demo event references
are not encrypted production records or cryptographic commitments. Static agent
explanations and fictional-credit receipts cannot represent provider calls or
real payments. The original signed backend and all live evidence gates remain
separate and unchanged.
