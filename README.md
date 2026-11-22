# HealthTrust AI

An **early synthetic-data demonstration**, not a production healthcare or
employment decision system. It issues a signed credential, lets a demo holder
preview and approve disclosure, and verifies a signed presentation against a
local trust key, status, expiry, audience, nonce and one-time request.

The server controls both signing keys and the demonstration uses shared role
tokens, one fixed holder, a single local trust anchor, and a single
organization. It does **not** provide independent holder identity, selective
disclosure, zero-knowledge proofs, Concordium integration, AI, compliance
decisions, production-grade security or standards interoperability. Never use
real clinician, patient or other sensitive data.

## Local demonstration

Requires Python 3.12+ and Node.js 20.9+. Run only on a trusted local machine.

```sh
python -m venv .venv
.venv/bin/pip install -r backend/requirements-dev.txt
.venv/bin/python backend/generate_demo_env.py
set -a; . ./.env; set +a
PYTHONPATH=backend .venv/bin/uvicorn app:app --host 127.0.0.1 --port 8000
```

In another terminal:

```sh
cd frontend
npm ci
npm run dev
```

Open `http://localhost:3000/demo`. Enter the three role-token values from
`.env` (not the signing keys), then follow the steps. The file is generated
with restricted permissions; it is local demo material, not managed secrets.
The API uses `healthtrust.db` locally and exposes OpenAPI at
`http://localhost:8000/docs`. Restarting with different signing keys makes
previously issued credentials unverifiable. Remove local demo data and
configuration only when they are no longer needed.

## Tests

```sh
PYTHONPATH=backend .venv/bin/pytest -q backend/tests
cd frontend && npm ci && npm run typecheck && npm run build
```

See [the baseline audit](docs/implementation-audit.md), [protocol and security
limitations](docs/credential-protocol.md), and [roadmap](docs/roadmap.md).
