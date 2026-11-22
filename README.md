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

## Current capabilities

- **Credential issuance:** A fictional issuer creates an Ed25519-signed,
  VC-shaped credential containing a synthetic clinician's specialty,
  registration status and training.
- **Demonstration wallet:** The holder role can view issued credentials and
  their local revocation status.
- **Consent and presentation:** A verifier creates a five-minute disclosure
  request. The holder previews the full set of claims and explicitly approves
  sharing before the server signs a presentation.
- **Verification:** The API checks the configured issuer and holder signatures,
  credential status and expiry, audience, nonce and request binding. A request
  is consumed once to prevent replay. Verification is not an eligibility
  decision.
- **Revocation and audit:** The issuer role can revoke a credential through
  the API. Successful issuance, requests, approvals, revocations and
  verifications produce minimal local audit records.
- **Developer tools:** A Next.js guided demo, versioned FastAPI endpoints,
  OpenAPI documentation, local database persistence, focused backend tests
  and frontend build and type checks.

These are local demonstration capabilities; see the limitations above and the
roadmap for features that are not yet implemented.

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
