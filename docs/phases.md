# Implementation phases

## 5 — Vercel HTTPS deployment and public wallet profile

User requested Vercel hosting and supplied an Ethereum address. Added integrated
public Next.js/private FastAPI services, same-origin authenticated bridge,
secret/data upload exclusions and explicit hosted setup-required behavior.
Configured the public Ethereum address as unverified, without using it as a
Concordium account. PR #10 carries the implementation. Source `908cf8b` deployed
Ready at https://healthtrust-ai-nine.vercel.app/dashboard. HTTP and browser
readback passed. Local validation: 37 backend passes, one PostgreSQL skip, six
desktop/mobile E2E passes, typecheck/build passed. Next dependency: hosted DB,
encryption/identity provisioning, separate native Testnet wallet and live gates.

## 1 — Recovery (7 December 2026)

Inspected both remote branches and all tracked source files. Main at `5ee1c25`
contains README only. Recovered the implementation at `278a857` from
`feature/advanced-healthtrust-platform`; its existing draft PR is #5.
No additional implementation branches existed at inspection.

Preserved the local signed-credential demo. Pinned SQLAlchemy 2.0.44 after
the previously unbounded dependency resolved to 2.1.10, whose mandatory native
extension could not load under the host's application-control policy.
Frontend typecheck and production build passed. Backend result recorded below
after execution. No Testnet transactions or ZK proofs were produced in recovery.

## Next dependencies

2. Isolated modular platform API: authenticated principals, tenant isolation,
encrypted PostgreSQL records, deterministic agents, proof protocol and audit.
3. Concordium service adapters, wallet UI, registry, MCP and A2A transports.
4. Dashboard, deployment environment, expanded tests and acceptance audit.

Each increment must report actual test results and external evidence. A failed
or unexecuted live acceptance gate remains incomplete regardless of local tests.

## 4 — Acceptance documentation and CI

Added/updated all twelve requested documents, a current requirement-by-requirement
audit, explicit live evidence limitations, starter schema/metadata instructions,
PostgreSQL/container/migration/E2E CI and a manually gated staging deployment
workflow. No deployment is triggered automatically. Local validation remains
35 backend passes, one PostgreSQL skip, four E2E passes, successful type/build,
migration rerun and dependency checks. Documentation links and workflow syntax
are checked separately. Latest hosted platform CI is not assumed to have run.
Next dependency remains wallet/issuer provisioning and genuine live acceptance;
no completion claim or Mainnet use is authorized by a successful local check.
`nRecovery validation: 10 backend tests passed; frontend typecheck and production build passed. Tests required local socket access outside the sandbox. Upstream deprecation warnings remain.

## 2 — Secure core

Added an isolated modular platform API, signed JWT principal validation, tenant/subject/role checks, encrypted storage, four deterministic agents, proof request/consent/evidence matching, randomized audit commitments, authenticated MCP and A2A tasks. The legacy demo remains isolated. 26 backend tests passed (10 preserved + 16 platform cases). Concordium fixtures test protocol and rejection logic only; no genuine cryptographic or Testnet success is claimed. Next dependency: wallet SDK UI, real issuer provisioning, registry/finality readback, migrations and deployment validation.

## 3 — Testnet adapters, wallet workspace and reproducible environment

Added all eight dashboard sections; official SDK wallet proof/issuance/signing flows; registry payload discovery, schema byte comparison and simulation; read-only Testnet finality; randomized commitment anchoring/readback; additive Alembic migration; Docker/Compose and desktop/mobile E2E. Patched dependency advisories. Validation: 33 backend tests passed, PostgreSQL integration skipped (no local server), four desktop/mobile E2E passed, frontend type/build passed, pip check passed, npm audit and installed-environment pip-audit reported zero known vulnerabilities. Browser inspection found and corrected SDK server-side WASM loading. Windows production build needed junction permission. No genuine project Testnet transaction or ZK proof is claimed. Next dependencies: documented issuer/wallet provisioning, stable hosted MCP transport, live proof/revocation/registry/anchor acceptance, independent protocol conformance and PostgreSQL/container CI results.
