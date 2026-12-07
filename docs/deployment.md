# Local development and deployment

## Integrated Vercel HTTPS deployment

The repository-root `vercel.json` now deploys two Vercel Services: public
Next.js `frontend/` and private FastAPI `backend/`. Deploy from the repository
root, not from frontend. The service binding supplies `BACKEND_URL`; the browser
uses `/api/backend/*` on the same HTTPS origin. The bridge preserves bearer
authorization, rejects foreign browser origins, bounds request size and blocks
the insecure legacy `/v1` service. Local keys, environments, databases and project
linkage are excluded by `.vercelignore` and `.gitignore`.

```powershell
npx --yes vercel@latest link --project healthtrust-ai
npx --yes vercel@latest deploy --prod
```

Until database/encryption/auth settings exist, the private service explicitly
returns `setup-required` and credential operations return 503. It never uses an
ephemeral SQLite database or uploads the local demo's tokens. Configure a hosted
PostgreSQL connection (`PLATFORM_DATABASE_URL=postgresql+psycopg://...`),
`STORAGE_ENCRYPTION_KEY`, `AUTH_PUBLIC_KEY_PEM` (the IdP public key), `AUTH_ISSUER`,
`AUTH_AUDIENCE`, `PUBLIC_API_URL=https://<domain>/api/backend`, frontend origin
and chain-reader URL. Run migrations against that database as a release step.
Keep Testnet live calls disabled until issuer provisioning and acceptance pass.

`NEXT_PUBLIC_ETHEREUM_ADDRESS` displays an external Ethereum account as
**ownership unverified**. It is not a Concordium sender, authentication principal
or payment authorization. A separate Concordium Testnet account must sign native
transactions; CIS-8 linking requires a genuine control proof. The optional
`NEXT_PUBLIC_CONCORDIUM_OPERATOR_ADDRESS` can constrain the selected native
account after that account is supplied. These settings are public, not secrets.

Local validation of this increment: 37 backend passes, one PostgreSQL skip,
six desktop/mobile E2E passes through the same-origin bridge, typecheck/build
passed. Deployment evidence is recorded separately after live readback.

## Local and PostgreSQL

Follow README using Python 3.12+ and Node 22+. Uvicorn explicitly loads
`.env.platform`; migrations accept `--env-file`. Application startup never
automatically changes platform schema. Run migrations before starting workers.
Generated keys/tokens/data stay ignored; `.dockerignore` excludes them from builds.

Generate the environment, append a unique `POSTGRES_PASSWORD` to `.env.platform`
(avoid URL-special characters unless encoded), then:

```sh
docker compose --env-file .env.platform up --build
```

Database has no host port; API/web bind loopback 8000/3000. API mounts only the
public auth key read-only and uses private-network PostgreSQL. It migrates before
uvicorn. `docker compose --env-file .env.platform down` stops without deleting data.
Docker/PostgreSQL are absent on the implementation host; Compose was not run
locally. CI defines PostgreSQL and container-build checks; inspect actual results.

## Vercel frontend

Import the reviewed repository branch with root `frontend`, Next.js preset,
Node 22, `npm ci` and `npm run build`. Set public `NEXT_PUBLIC_API_URL` to the
platform HTTPS URL before building. It is not a secret. Set API `FRONTEND_ORIGIN`
to the exact frontend origin. Stage synthetic data only.

`/api/chain/{hash}` is a Node route with fixed Testnet gRPC. Confirm outbound
port 20000 and configure hosting rate limits; unavailable status returns 503.
Concordium server packages are externalized so WASM assets resolve correctly.
Browser wallet imports are deferred until an action, avoiding server execution.

## FastAPI hosting: Render Docker service

Create managed PostgreSQL and a private issuer service. Deploy repository-root
Docker context with `backend/Dockerfile`. Provide through the host's secret/config
system: `PLATFORM_DATABASE_URL=postgresql+psycopg://...` with required TLS,
`STORAGE_ENCRYPTION_KEY`, public-key file path, trusted `AUTH_ISSUER`, `AUTH_AUDIENCE`,
exact `FRONTEND_ORIGIN`, public `PUBLIC_API_URL`, issuer/schema/metadata settings,
and `CHAIN_READER_URL` pointing to the frontend `/api/chain` endpoint.
Keep `ENABLE_LIVE_TESTNET=false` until provisioning/network checks pass.

Run pre-deploy `python -m healthtrust.migrate` with Docker's `PYTHONPATH` set.
Use `/health` plus database/chain monitoring. Start with one replica until shared
rate limiting and multi-worker operational checks pass. Keep secrets/issuer/DB
private and disable body logs. Do not publicly host the legacy `app:app` service.
Production identity/session/security gates remain prerequisites for public use.

## CI/CD

`platform.yml` runs backend/PostgreSQL, migrations, frontend type/build,
desktop/mobile E2E, dependency audit and both container builds. `deploy.yml` is
manual: synthetic-Testnet confirmation, protected `staging` environment, backend
tests, then `RENDER_DEPLOY_HOOK` secret. Configure that hook for the reviewed
branch. A hook starts deployment, not proof of success. Vercel can provide PR
previews through its own integration. No deployment was performed here.
