# HealthTrust AI

**Easy Testnet connection:** Use **Connect CCD wallet** in the default dashboard.
Install and unlock Concordium Wallet for Web in a supported desktop browser,
select Testnet and approve Connect. This shares public account access only;
demo actions remain simulated. See the [wallet demo guide](docs/live-wallet-demo.md).

Synthetic healthcare workforce credential research using Next.js, TypeScript,
FastAPI, encrypted PostgreSQL records and Concordium **Testnet**.

**Acceptance status: incomplete.** Local tests do not establish live Web3 ID
issuance, genuine wallet ZK proof acceptance, CIS-8004 registration or chain
anchoring. See the [implementation audit](docs/implementation-audit.md).
HealthTrust does not make employment, professional eligibility or clinical decisions.

**HTTPS workspace:** [healthtrust-ai-nine.vercel.app/dashboard](https://healthtrust-ai-nine.vercel.app/dashboard).
The dashboard opens in **Synthetic demo** mode: Load workspace, Create draft,
wallet illustrations, consent, agent tasks, registry/audit examples and payment
controls produce browser-only results without tokens or API setup. Use the
Workspace mode selector for **Live Testnet** and real Anthropic explanations.

The frontend and private FastAPI service are deployed on Vercel. Live credential
operations remain in explicit setup-required mode until hosted PostgreSQL,
encryption and identity are configured. The supplied Ethereum address is shown
as an unverified external wallet; native signing requires a Concordium Testnet
account. See [deployment evidence](docs/evidence/vercel-deployment.json).

**Try the credential journey:** [Browser-only demo](https://healthtrust-ai-nine.vercel.app/demo).
Choose synthetic Issuer, Holder and Verifier profiles to explore issuance,
disclosure, consent and simulated results without an API connection. Access-denied
options illustrate rejected actions. No signatures, ZK proofs or transactions
are generated or verified in this mode.

**Optional live AI:** In Live Testnet mode, Agent Playground includes authenticated Anthropic
explanations of fixed synthetic scenarios. Configure server-only secrets using
[these instructions](docs/anthropic-explanations.md). AI text is advisory and
never grants verification success or enables Testnet operations. A provider
connection is unverified until an actual Anthropic request succeeds.

## Available implementation

- Ten-section light dashboard at `/dashboard`; browser simulation and separate
  local signed API demo at `/demo`.
- Colourful analytics with source/category filters, sorting, accessible chart
  tables and aggregate-only CSV export; hypothetical policy lab, observed setup
  checklist and a four-step quick tutorial. [Feature guide](docs/dashboard-features.md).
- Modular API in `backend/healthtrust/`, preserving the legacy `backend/app.py`.
- Signed access tokens, tenant/subject/role boundaries, encrypted records,
  optimistic concurrency, request bounds and process-local IP rate limiting.
- Four deterministic agents with authenticated MCP tools and A2A discovery/tasks.
- Official Concordium Web3 ID issuer/verifier adapters and wallet SDK flow.
- Official registry MCP discovery and registration preparation; browser signing
  compares parameters against the on-chain schema and simulates first.
- Randomized audit commitments, wallet submission and independent finality/data readback.
- Alembic migrations, PostgreSQL Compose, backend/E2E tests, CI and manual staging CD.

No LLM can override verification. Payments are **disabled**. No verification badge
or transaction confirmation is displayed without evidence. The complete live
credential/registry/anchoring journey has not passed acceptance.

## Start locally

Requires Python 3.12+ and Node.js 22+. From repository root on Windows:

```powershell
python -m venv .venv
.venv/Scripts/python -m pip install -r backend/requirements-dev.txt
.venv/Scripts/python backend/generate_platform_env.py
$env:PYTHONPATH='backend'
.venv/Scripts/python -m healthtrust.migrate --env-file .env.platform
.venv/Scripts/python -m uvicorn healthtrust.api:app --env-file .env.platform --host 127.0.0.1 --port 8000
```

In another terminal:

```powershell
cd frontend
npm ci
npm run dev
```

Open [the workspace](http://localhost:3000/dashboard). The generator writes
eight-hour role tokens to ignored `work/local/{role}.token` files and discards
its temporary auth signing key. Paste one token into the dashboard and switch
tokens to exercise separate roles. These are local synthetic identities,
not an enterprise identity provider. No wallet private key is requested.

On Linux/macOS, substitute `.venv/bin/python` and `export PYTHONPATH=backend`.
SQLite is the default local convenience; [Compose](docs/deployment.md) provides
PostgreSQL. The generator refuses to overwrite an existing environment.

Live calls default to disabled. Without an issuer registry, credential drafting
and proof requests return an explicit setup error. Configure the services in
[Concordium integration](docs/concordium-integration.md) before enabling Testnet.
Never convert missing integrations into simulated success.

## Check the implementation

```powershell
$env:PYTHONPATH='backend'
.venv/Scripts/python -m pytest -q backend/tests
cd frontend
npm ci
npm run typecheck
npm run build
npx playwright install chromium
$env:E2E_PYTHON=(Resolve-Path ../.venv/Scripts/python.exe).Path
npm run test:e2e
```

E2E uses ports 3002/8001, an ignored synthetic database and a fictional registry
identifier with live calls disabled. It does **not** inject a successful ZK proof.
The PostgreSQL test requires a dedicated `TEST_DATABASE_URL`, otherwise it skips.

## Documentation

| Guide | Purpose |
| --- | --- |
| [Architecture](docs/architecture.md) | Components and trust boundaries |
| [Concordium integration](docs/concordium-integration.md) | Wallet, Testnet, issuance and finality |
| [Credential protocol](docs/credential-protocol.md) | Consent and genuine proof verification |
| [MCP integration](docs/mcp-integration.md) | Tools and A2A tasks |
| [Agent registry](docs/agent-registry.md) | Cards, ownership and metadata evidence |
| [Security](docs/security-and-threat-model.md) | Controls and remaining threats |
| [Governance](docs/governance.md) | Human oversight and data handling |
| [Deployment](docs/deployment.md) | Compose, Vercel and FastAPI hosting |
| [Testing](docs/testing.md) | Fixtures and acceptance gates |
| [Demo](docs/hackathon-demo.md) | Honest demonstration sequence |
| [Audit](docs/implementation-audit.md) | Evidence and remaining work |
| [Phases](docs/phases.md) | Incremental branches and validation |

## Preserved legacy demo

`backend/app.py` and `/demo` retain the original server-key Ed25519 journey.
Generate `.env` using `backend/generate_demo_env.py`, then run
`uvicorn app:app --env-file .env --app-dir backend` **instead of** the platform API.
It uses shared local tokens, full disclosure, plaintext SQLite and server-held
holder keys. It has no ZK proofs or Testnet connection. Keep it local and synthetic;
do not expose it through the platform host.
