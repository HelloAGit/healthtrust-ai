# HealthTrust AI

Privacy-preserving healthcare workforce credential verification using
verifiable credentials, Concordium and AI compliance agents. **This repository
currently provides an early synthetic-data demonstration, not a production
healthcare or employment decision system.**

## What works today

- **Signed credential issuance:** An authenticated demo issuer creates a
  synthetic clinician credential with specialty, registration status and
  training claims. The API signs it using Ed25519.
- **Local credential wallet:** The holder demo role can retrieve issued
  credentials and see their local revocation status.
- **Proof requests and consent:** A verifier creates a five-minute request.
  The holder can preview the complete set of claims and explicitly approve
  sharing before a signed presentation is created.
- **Fail-closed demo verification:** The API checks issuer and holder
  signatures, trusted demo identities, credential expiry and revocation,
  audience, nonce and request binding. A successful request can only be
  consumed once.
- **Audit and developer API:** Successful issuance, revocation, request,
  approval and verification events are stored locally. Versioned FastAPI
  endpoints provide interactive OpenAPI documentation.
- **Guided web demo and checks:** A Next.js interface walks through issuance,
  wallet access, disclosure preview, consent and verification. Automated
  backend tests and frontend type/build checks run in GitHub Actions.

Verification only reports whether this demo credential and presentation pass
its configured checks. It is not a workforce eligibility or compliance
decision.

## Important limitations

Use synthetic data only. This application is **not suitable for real clinician
or patient information, public deployment or production use**. The server
controls both signing keys, uses shared role bearer tokens and represents a
single demo holder and organization. Those tokens do not establish real user
identity or meaningful holder binding.

The credential is VC-shaped, but interoperability with a W3C credential or
presentation profile has not been established. The demo shares the entire
credential: it does not implement selective disclosure or zero-knowledge
proofs. There is no Concordium connection, AI provider, policy engine, real
registry connection, production authentication, multi-tenancy, encrypted
storage, managed key service, rate limiting or production security assessment.
Do not interpret a signed credential as a privacy-preserving proof.

## Run the local demonstration

Requires Python 3.12+ and Node.js 20.9+. Run it only on a trusted local
machine.

Create a Python environment, install dependencies and generate local
demonstration keys and role tokens:

```sh
python -m venv .venv
.venv/bin/pip install -r backend/requirements-dev.txt
.venv/bin/python backend/generate_demo_env.py
```

Start the API in the first terminal:

```sh
set -a
. ./.env
set +a
PYTHONPATH=backend .venv/bin/uvicorn app:app --host 127.0.0.1 --port 8000
```

Start the frontend in a second terminal:

```sh
cd frontend
npm ci
npm run dev
```

Open [http://localhost:3000/demo](http://localhost:3000/demo). Enter the
`DEMO_ISSUER_TOKEN`, `DEMO_HOLDER_TOKEN` and `DEMO_VERIFIER_TOKEN` values from
the root `.env` file into their respective fields, then follow the on-screen
steps. **Do not enter or share the signing keys.** The `.env` generator
creates the file with restricted permissions and will not overwrite an
existing file. The `.env` file is local demo material, not managed secrets.

The API health check is at
[http://localhost:8000/health](http://localhost:8000/health), and interactive
API documentation is at [http://localhost:8000/docs](http://localhost:8000/docs).
SQLite data is stored in `healthtrust.db`. Starting with different signing
keys makes previously issued credentials unverifiable. Protect or remove
local demo data and configuration when no longer needed.

## API overview

| Method | Endpoint | Demo role | Function |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | Health and demo-mode status |
| `POST` | `/v1/credentials` | Issuer | Issue a synthetic signed credential |
| `POST` | `/v1/credentials/{credential_id}/revoke` | Issuer | Revoke a local demo credential |
| `GET` | `/v1/wallet` | Holder | List the demo holder's credentials |
| `POST` | `/v1/requests` | Verifier | Create a short-lived presentation request |
| `GET` | `/v1/requests/{request_id}/preview` | Holder | Preview the full disclosure |
| `POST` | `/v1/requests/{request_id}/approve` | Holder | Approve sharing and create a presentation |
| `POST` | `/v1/requests/{request_id}/verify` | Verifier | Verify and consume the presentation request |

Protected endpoints require `Authorization: Bearer <role-token>`. This is a
local demo mechanism, **not production authentication or authorization**.

## Run checks

From the repository root, after installing the dependencies above:

```sh
PYTHONPATH=backend .venv/bin/pytest -q backend/tests
cd frontend
npm ci
npm run typecheck
npm run build
```

## Repository layout

```text
backend/       FastAPI API, SQLAlchemy models, local demo key generator, tests
frontend/      Next.js overview and interactive credential demonstration
docs/          Implementation audit, protocol/security limitations, roadmap
.github/       Copilot instructions and CI workflow
```

See the [implementation audit](docs/implementation-audit.md), [credential
protocol and security limitations](docs/credential-protocol.md), and
[roadmap](docs/roadmap.md) for audited status and incomplete work.
