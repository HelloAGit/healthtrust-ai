# Implementation audit

## Easy read-only Testnet connection — 9 December 2026

Production deployment `dpl_3Wmxbs7PYizjtuCeoFZgTCiwgrBQ` is READY at the
public dashboard, source `bd19756780d200cf3412810eea61700e1a8e8cc1`.
Public browser smoke confirmed HTTP 200, the default demo, connection controls
and missing-extension guidance without a false connected badge. Screenshot
review passed. Health still reports setup-required, live calls off and payments
disabled. [Deployment evidence](evidence/easy-wallet-deployment.json);
[draft PR 16](https://github.com/HelloAGit/healthtrust-ai/pull/16).

Connect CCD wallet is available in the default synthetic dashboard. Public
account approval uses the official wallet API, Testnet genesis checks and
address checksum validation. Missing/locked extension, rejected approval,
network changes, multiple approved accounts, cancellation and listener cleanup
have explicit handling. A short in-app guide explains desktop extension setup,
public address sharing, saved permissions and the remaining live dependencies.

Validation: 39 unit tests, 56 desktop/mobile E2E tests, TypeScript and production
build pass. Wallet approval tests are mocks, not genuine user-wallet evidence.
No new live signing, ownership proof, issuance, ZK verification, registration,
anchor or payment evidence was obtained. Core acceptance remains incomplete.
Next dependency: user approves a real Testnet connection in a supported desktop
browser; live credentials still need database/encryption/identity and issuer setup.

## Interactive synthetic dashboard — 9 December 2026

The dashboard now defaults to an isolated Synthetic demo component. Load
workspace and Create draft work without API tokens or a wallet. All sections
have local, labelled demonstration actions, including consented presentation,
registry/cards, structured agent tasks, static explanations, governance,
audit examples and fictional-credit payment controls. A result summary links
to the JSON output. Fixed synthetic inputs only; no personal records are used.

The original live dashboard remains separate behind the Workspace mode
selector. Switching modes discards tokens, consent and local records; the
selector is disabled during an in-flight live operation. Demo roles cannot
authenticate API calls. Demo result flags always identify browser simulation,
no cryptographic verification and no on-chain transaction. Simulated receipt
IDs/event references cannot be mistaken for real transaction hashes.

Validation: 31 unit and 40 desktop/mobile E2E checks passed, along with
TypeScript and the production build. With API routes blocked, the entire local
credential/consent journey and other demo actions still work. Negative cases
include wrong roles, expired/replayed requests, absent consent, recipient/amount
limits and payment idempotency conflicts. Existing live gates remain covered.
No backend module, signing code or paid-provider configuration was changed.
Live credential provisioning and core acceptance remain incomplete.

Deployed `0712368` to Vercel production (Ready). The public dashboard completed
the demo load/draft/wallet/consent journey and registry, agent, audit, governance
and fictional-payment actions at 1440×1000 and 390×844, with every API request
blocked: zero API calls and zero console errors. Real Anthropic configuration
remains ready, while the live credential service reports setup-required and
real payments remain disabled. See
[deployment evidence](evidence/interactive-demo-deployment.json) and draft
[PR #15](https://github.com/HelloAGit/healthtrust-ai/pull/15).

## Analytics, scenario lab and tutorial — 9 December 2026

Added Overview chart previews, dedicated Analytics/Tutorial views, category and
source filters, bar sorting, accessible chart tables, aggregate-only CSV,
an observed setup checklist and a four-step tutorial. The separate educational
policy lab uses hypothetical assumptions and always reports no credential
verification. Existing server policy, auth, wallet signing, AI and Testnet gates
are preserved; no backend module or dependency was changed.

Illustrative counts are labelled throughout, with no sample successful proof or
finalized credential. Session data comes only from the loaded API response;
clearing authentication cannot substitute samples. Export cells use fixed
labels/counts and exclude tokens, identifiers, addresses and attributes.

Validation: 22 unit tests and the full 28 desktop/mobile E2E checks passed,
including filtering, export contents, source clearing, hypothetical outcomes,
tutorial routing and preserved workflows. TypeScript and production build
passed. Desktop/mobile screenshots were inspected; a small checklist layout
refinement passed a focused eight-check desktop/mobile rerun. No real inference, signing or chain
transaction was triggered by these tests. Credential backend provisioning and
live acceptance remain incomplete; Clerk terms acceptance is still pending.

Deployed `d882575` to Vercel production (Ready). The public dashboard passed
1440×1000 and 390×844 checks for charts, filters, aggregate downloads,
hypothetical outcomes and tutorial navigation with zero console errors. AI
configuration remains ready; credential API remains setup-required and Testnet
calls/payments stay disabled. See
[deployment evidence](evidence/dashboard-insights-deployment.json) and draft
[PR #14](https://github.com/HelloAGit/healthtrust-ai/pull/14).

## Native Testnet wallet profile — 9 December 2026

The operator supplied the public Concordium account recorded in
[wallet evidence](evidence/concordium-wallet-profile.json). SDK 12.1.0 accepted
its Base58 checksum; the fixed Testnet node returned account index 20764 at a
finalized block after the genesis check. This proves account existence on that
network, not wallet ownership or professional identity. No signature or
transaction was requested and funding was not assessed.

Set `NEXT_PUBLIC_CONCORDIUM_OPERATOR_ADDRESS` for Production and Preview and
redeployed source `9b41882` as `dpl_9i6ZYi9a8BLD221pKjcgdFbM5c8N` (Ready).
The public dashboard returned 200 and its referenced JavaScript contains the
configured address. Existing wallet connection checks now require that account
and Testnet. No application code changed, so no unrelated tests were repeated.

During the prior backend investigation, Neon Free resource
`healthtrust-synthetic-postgres` was provisioned and connected to this Vercel
project. Backend connection configuration and migrations are not yet completed.
Clerk Hobby installation requires the operator's marketplace terms acceptance;
its browser page is awaiting manual action. Encryption, API identity and issuer
provisioning remain outstanding. The credential health endpoint still reports
setup-required and live Testnet calls disabled. Core acceptance is incomplete.

## User-confirmed Anthropic inference — 8 December 2026

The operator supplied the successful Verification explanation shown in Agent
Playground: model `claude-haiku-5-5`, 291 input tokens and 249 output tokens.
It correctly described the fixed no-proof scenario as insufficient evidence,
kept human review required and labelled its response advisory. This is
user-reported live inference evidence, not an independently inspected provider
request or a cryptographically verified credential. The other three agent
explanation roles have not been independently demonstrated live.

No secrets were shared or read, and no new Testnet evidence was provided. The
AI explanation activation is user-confirmed; credential operations still depend
on hosted database, encryption, identity and issuer provisioning. Core
acceptance remains incomplete. Earlier untested statuses below describe the
deployment checks before this user test.

## Production secrets redeployment — 8 December 2026

At a subsequent explicit redeploy request, source `d7b35e9` was deployed as
`dpl_FuduVkS7BhpyUNyJPyJsUigSaX5L` and reached Ready. The public readiness
endpoint again returned enabled/configured/ready with provider connection
untested and credential operations disabled. The operator was prompted to test
an explanation privately in Agent Playground. No provider call was made by the
agent and no secret values were read.

At the operator's request, redeployed `fa89029` after both Production Secret
variables were added. Vercel deployment `dpl_AbmjnQydY8UbDSQJFeAPJMTmbZNH` is
Ready. Public explanation status now reports enabled/configured/ready; actual
provider connectivity remains untested. No secret values were read. Both
desktop and mobile checks confirmed configuration readiness with zero console
errors; invalid bearer tokens returned 401. The credential service still
reports setup-required, live Testnet calls false and payments disabled.
See [redeployment evidence](evidence/anthropic-secrets-redeployment.json).
The operator can now enter their private explanation access token in Agent
Playground to make the first authenticated inference. Core acceptance remains
incomplete; no chain evidence was added.

## Optional Anthropic explanations — 8 December 2026

Added an independently authenticated explanation endpoint and Agent Playground
panel for the four agents. Only fixed fictional scenarios reach Anthropic, with
no tools, records, credentials, signing keys or caller-supplied prompts. Output
is advisory plain text and cannot alter deterministic checks. Configuration and
successful inference are shown separately. Testnet operations remain gated.

Validation: 17 endpoint-boundary unit tests and 20 desktop/mobile E2E tests
passed, along with TypeScript and the production build. Success cases in tests
use explicit provider stubs; no genuine Anthropic call has been made. Real
inference requires the operator's Production Secret variables and redeployment.
Per-instance quotas are not a global spending cap; provider budgets are required
and per-user identity/shared quotas remain a multi-user rollout dependency.
See [setup and limitations](anthropic-explanations.md). Core acceptance remains
incomplete; no new on-chain evidence exists.

Source `993e6a7` is deployed Ready on Vercel. Public status returned enabled
but unconfigured, with provider connection untested. Desktop/mobile deployed
checks confirmed the setup gate and zero browser console errors. Production
secrets and an authenticated real inference remain the next dependency. See
[deployment evidence](evidence/anthropic-explanations-deployment.json) and draft
[PR #12](https://github.com/HelloAGit/healthtrust-ai/pull/12).

## Browser demo increment — 8 December 2026

The credential journey now has role-specific dropdowns for authorised and
access-denied synthetic examples. Browser simulation runs independently of the
API and explicitly reports no cryptographic verification or chain evidence.
It requires preview and explicit approval before its simulated result, rejects
request replay and clears state on role/mode changes or reset. Custom local API
tokens remain in a separate mode; hosted authentication is not bypassed.

The existing production `/api/backend/health` returned HTTP 200 with
`mode=setup-required` during this increment. PostgreSQL, encryption and identity
configuration remain absent. A dashboard connection failure now links to the
independent browser demo; this does not enable live credential operations.
Core live Testnet acceptance remains incomplete. Next dependency: provision the
documented managed database, encryption and identity settings, then the issuer.

Validation: 14 desktop/mobile Playwright tests passed, including a complete
browser journey with backend requests blocked, role denials, consent gates,
replay rejection, reset, mode separation and the preserved platform tests.
Production build and TypeScript checks passed. On Windows, verification needed
unsandboxed package junction creation, the installed browser cache path and a
fresh ignored output directory with tracing off to avoid locked artifacts.

Deployed source `06106ca` is Ready on Vercel. The public `/demo` completed the
entire simulated journey at 1440×1000 and 390×844 with zero browser console
errors; hosted health still reports setup-required. See
[deployment evidence](evidence/credential-journey-deployment.json) and draft
[PR #11](https://github.com/HelloAGit/healthtrust-ai/pull/11). No additional
live Testnet acceptance evidence was generated.

## HTTPS deployment update — 7 December 2026

User-authorized Vercel deployment completed for source commit `908cf8b`:
[HealthTrust HTTPS dashboard](https://healthtrust-ai-nine.vercel.app/dashboard).
The deployment is Ready and both services built. Unauthenticated dashboard and
same-origin health readback returned HTTP 200. Browser inspection confirmed the
exact user-supplied Ethereum address, ownership-unverified label and setup-required
notice. Public address configuration grants no authentication or spending rights.
A separate Concordium Testnet account is still required for native signing and
genuine CIS-8 proof would be required to link it to Ethereum.

This increment passed 37 backend tests (one PostgreSQL integration skip), six
desktop/mobile bridge/E2E checks and frontend typecheck/build. The private hosted
API explicitly requires managed PostgreSQL, encryption and identity settings;
credential operations return 503 until provisioned. No local keys, demo tokens
or local data were uploaded. The single CLI-created verification bypass was
revoked after testing. No new on-chain evidence exists. Core acceptance remains
incomplete; this supersedes earlier statements that no deployment existed.

## Current acceptance: 7 December 2026 — INCOMPLETE

The sections dated November below are historical. The current implementation
is on stacked feature branches; main is deliberately not merged. Both available
original branches and every tracked source/config/test file were inspected.
Main `5ee1c25` contained README only; code was restored from feature branch
`278a857`, preserving the existing demo and its tests.

| Requirement | Implemented and locally checked | Open acceptance dependency |
| --- | --- | --- |
| 1. Repository recovery | Restored existing app; separate recovery PR #6 | Review/merge through PR workflow |
| 2. Modular architecture | Next.js/TS, separate FastAPI services/auth/store/transports, encrypted SQLAlchemy, Alembic and PostgreSQL Compose | PostgreSQL/container CI execution and operational validation |
| 3. Testnet/wallet/finality | SDK genesis guard; wallet submission; fixed node readback and reject handling | No project wallet transaction/finality evidence |
| 4. Four credential categories | Synthetic enums/schema, wallet add callback and official issuer adapter | Deploy issuer and issue all four categories on Testnet |
| 5. Genuine proofs | Wallet statement builder; official crypto verifier; deterministic binding/freshness/replay checks | No wallet-generated ZK proof has been successfully verified live; fixtures are not proofs |
| 6. Four agents | Narrow deterministic Credential/Verification/Compliance/Audit services | No LLM reasoning layer (optional); no autonomous decisions |
| 7. CIS-8004 | Cards, preparation, schema-byte comparison/simulation, owner/hash/status observations | No registered project agents; independent card conformance and wallet ownership enrollment incomplete |
| 8. Official MCP | Fixed endpoint, session/discovery/read/build adapter, Testnet forced | Hosted HTTP framing failed in this environment; normal end-to-end session unconfirmed |
| 9. HealthTrust MCP | Four authenticated/authorized tools; official MCP SDK initialization/discovery/call passes locally | Broader deployed multi-client conformance remains open |
| 10. A2A | Discovery, verified bearer identity, tasks/idempotency, transactional crash recovery; official SDK card/send/poll passes locally | Synchronous local agents only; no deployed peer/chain identity or outbound delegation |
| 11. Audit | Encrypted off-chain events, fresh random salts/commitments, wallet registerData and exact finality readback | No genuine anchor evidence; immutable checkpoint/deletion detection missing |
| 12. Optional x402 | Explicitly disabled; no execution or receipts | Recipient limits, spending budget, approvals/idempotency/receipts required before enabling |
| 13. Dashboard | All eight requested light-theme sections, desktop/mobile navigation and consent gates | Wallet extension/live journey awaits provisioning |
| 14. Security | Signed JWT claims/roles, tenant/subject boundaries, encryption, wallet custody, request limits, fixed policy/schema injection defenses | Production login/session/enrollment, revocation/JWKS, KMS/RLS, shared quotas, CSP and independent assessment |
| 15. Tests/CI | Preserved + platform tests; desktop/mobile E2E; PostgreSQL/container/migration workflow; manual staging CD | Latest expanded hosted CI not yet proven; no live cryptographic acceptance |
| 16. Reproducibility/deployment | Pinned direct Python dependencies, npm lock, Docker/Compose and Vercel/Render instructions | No deployment or local Docker/PostgreSQL runtime |

### Validation observed locally

- Backend: **35 passed, 1 skipped** (the PostgreSQL test needs a dedicated URL).
  Includes official MCP 2.3.0 and A2A 0.3.22 client exchanges through ASGI HTTP.
- E2E: **4 passed**, covering desktop/mobile navigation, authentication, request,
  policy rejection without proof, holder preview and consent/wallet gates.
- Frontend typecheck and production build passed. Visual browser inspection
  caught an SDK SSR/WASM load error; deferred browser imports and server package
  externalization corrected it. Windows build needed package junction permission.
- Explicit migration ran successfully and reran without schema changes.
- `pip check` passed. Installed-environment `pip-audit` reported no known
  vulnerabilities after patching FastAPI/Starlette/pip. `npm audit` reported zero
  vulnerabilities after overriding the SDK's vulnerable UUID dependency.
- The final SDK test environment completed without warnings; the earlier
  httpx TestClient warning disappeared after the current SDK installed httpx2.
- Recovery PR #6's original hosted Demo checks completed successfully in
  [run 47898785303](https://github.com/HelloAGit/healthtrust-ai/actions/runs/47898785303).
  This does not establish the later platform's hosted checks.

### Genuine external evidence and transport limits

Official docs and issuer/verifier source were inspected. A public diagnostic
`tools/call contract_info` with `network=testnet` returned CIS-8004 `<12802,0>`
and CIS-8 `<12801,0>` on 7 December. Normal curl/httpx processing failed on
malformed HTTP chunk framing. The captured raw JSON could be parsed for that
diagnostic read only. The adapter correctly returns unavailable instead of
declaring registration. There are **no project-issued live credentials, accepted
ZK presentations, registered agents, payment receipts or audit anchor hashes**
in the evidence record.

### Next dependency

Provision a wallet-owned Testnet issuer registry and privately operated official
issuer, publish schema/metadata, configure the local public identifiers, and
run the documented wallet acceptance sequence. Keys remain in wallet/issuer
secret storage. Complete PostgreSQL/container CI and independent MCP/A2A/card
checks, implement missing enrollment/operational controls, then assess all
mandatory live gates. Optional payments may stay disabled. Until then the
project is an implemented research platform with open core acceptance gates,
not a completed or production-ready credential verification platform.

## Baseline: 2026-11-22

Audited `main` at `4e6ccfa46224c61974caae74dd72edabec3e7e7d`. The
entire tracked tree consisted of `README.md`, a two-line product description.
There were no package manifests, source files, tests, workflows, migrations or
deployment files. No tests could be run: none existed.

| Capability | Baseline | Evidence and issue | Priority and corrective action | Test coverage |
| --- | --- | --- | --- | --- |
| Frontend and API | Missing | `README.md` only; no application | P0: implement and exercise an end-to-end demo | None |
| Database and migrations | Missing | No schema or configuration | P0: persistent storage and migrations | None |
| Issuance, wallet, proof and status | Missing | No credential code or trust registry | P0/P1: signed credentials, explicit consent, verification and status | None |
| Authentication, authorization and tenancy | Missing | No identity or access controls | P1/P4: membership-based authorization and isolation | None |
| Audit and security | Missing | No security controls or configuration | P1: audit, anti-replay, secure key management and threat assessment | None |
| AI and policy evaluation | Missing | No agents, policies or provider integrations | P2: structured extraction, approval and deterministic decisions | None |
| Concordium and privacy proofs | Missing | No blockchain integration or proofs | P3: investigate official supported flows; fail closed | None |
| Enterprise integrations and analytics | Missing | No adapters, metrics or SaaS models | P4: implement tenant-scoped services | None |
| CI, deployment and observability | Missing | No `.github` workflows, containers or deployment files | P0/P1: reproducible build and checks; then operational controls | None |
| Regulatory readiness | Missing | No assessments or governance artifacts | P1: document gaps; no compliance or certification claims | None |

This is a baseline audit, not a claim about functionality added after this
commit. Later changes must be assessed against their actual tests and stated
limitations.

## Initial demonstration increment

The branch adds a local FastAPI/SQLAlchemy service (`backend/app.py`), a Next.js
overview and guided demo (`frontend/app/`), a synthetic-only setup script,
focused tests and a basic CI workflow. It remains a single-organization,
server-controlled-key demonstration, not a complete P0 or P1 milestone.

| Capability | Status | Evidence, test coverage and remaining corrective action |
| --- | --- | --- |
| Issuance, wallet, consent and verification | Partial | `backend/app.py`, `frontend/app/demo/page.tsx`, `backend/tests/test_demo.py`; signed demo JWTs, full-claim preview and replay checks work locally. Implement independent holder custody, interoperable standards, authenticated requests, robust status and remaining routes. |
| Database | Partial | SQLAlchemy models and automatic table creation in `backend/app.py`; SQLite used in tests. Add migrations, PostgreSQL integration tests, encryption and operational controls. |
| Authentication and authorization | Partial | Three configured shared demo tokens, tested for role separation in `backend/tests/test_demo.py`. Replace with real users, sessions, memberships and tenant isolation. |
| Audit and security | Partial | Minimal success-event records and replay protection in `backend/app.py`; failure auditing, audit integrity, managed keys, transport and rate limiting remain missing. |
| AI, policy and agents | Missing | No extraction, deterministic eligibility, agents or durable queue. |
| Concordium and privacy proofs | Missing | No selective disclosure, zero-knowledge proof or Testnet integration. The presentation is signed, not private. |
| Enterprise and compliance | Missing | No tenancy, analytics, integrations, governance assessments or deployment readiness. |
| CI and deployment | Partial | `.github/workflows/checks.yml` runs backend tests and frontend type/build checks. End-to-end automation, security scanning, container build, migrations and deployment are missing. |

Locally on 2026-11-22, 10 backend tests passed; the frontend typecheck and
production build passed; `npm audit --omit=dev --audit-level=high` reported no
vulnerabilities. A manual browser run completed issuance, wallet, preview,
approval and verification. These results do not establish production security,
standards interoperability or the remaining requested scenarios. The backend
test run emitted a Starlette TestClient deprecation warning.
