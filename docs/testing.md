# Testing and acceptance

## Read-only wallet connector — 9 December 2026

39 unit and 56 desktop/mobile E2E tests pass. Wallet tests use an injected mock
provider and cover approval, checksums, wrong network, locked/missing extension,
rejection, account selection, copying, cancellation, late replies, lifecycle
invalidation and listener cleanup. Signing and proof call counters remain zero.
No genuine user extension connection or account ownership is established by
these tests. Production build and TypeScript checks pass.

## Interactive dashboard demonstration

The current frontend suite passes **39 unit tests and 56 desktop/mobile E2E
checks**. Default demo tests block all `/api/*` requests and still complete
loading, draft creation, wallet illustration, explicit consent and simulated
review. Registry/card, all four local tasks, governance, audit/anchor examples,
CSV provenance, profile denials and reset are exercised. Payment tests cover
approval, recipient and amount limits, budget, idempotency and conflicts.

Live-mode tests explicitly select Live Testnet and retain their original auth,
consent, AI, wallet and disabled-spending assertions. Mode-switch tests confirm
that tokens and demo records are discarded. No real model call or signature is
made by these checks. Demo acceptance is not live credential acceptance.

## Analytics and tutorial checks

The expanded suite passes 22 unit checks and 28 desktop/mobile E2E checks.
Analytics tests cover unknown-state grouping, historical proof classification,
category filtering, export provenance and exclusion of caller-supplied labels.
Browser tests cover CSV downloads, no sample substitution after token removal,
plainly hypothetical policy results and four-step tutorial routing. Existing
authentication, consent, AI and browser-demo tests remain in the full suite.
Screenshots are disposable synthetic artifacts in ignored `work/`.

Sample and mocked-session test cases do not establish live credential or
Testnet functionality. The hypothetical policy lab is educational and never
calls the cryptographic verifier or changes backend decisions.

## Anthropic explanation checks

Run `cd frontend && npm run test:unit` for 17 browser-independent endpoint
boundary tests. Run `npm run test:e2e` for 20 desktop/mobile checks including
readiness, bearer failure, mocked advisory output, literal HTML rendering and
scenario reset. The local E2E server forces AI off and successful UI cases use
explicit mocks. CI runs the unit suite before typecheck/build. These checks do
not establish live provider connectivity; record a genuine call after secure
secret configuration and redeployment. See [setup](anthropic-explanations.md).

## Browser-only journey checks

The Playwright suite includes `/demo` on desktop and mobile: role selection,
access denials, synthetic issuance and wallet view, disclosure preview, explicit
consent, simulated result, replay rejection, reset and Local API mode separation.
Backend requests are blocked in the complete simulation test to prove it works
independently. The dashboard API-failure test follows its browser-demo link.
The 8 December 2026 run passed all 14 desktop/mobile tests. Simulation tests do
not satisfy any live cryptographic or Testnet acceptance gate.

The legacy tests exercise actual local Ed25519 signatures, consent, revocation,
audience/nonce/signature/expiry failures and replay. Platform tests use explicit
Concordium protocol fixtures for evidence-binding logic. Those fixtures implement
no ZK cryptography and must never be cited as Testnet evidence.

Coverage includes tenant/subject/role isolation, token validation, exact
statements/challenge, wrong-network/extra/stale evidence, ciphertext substitution,
MCP permission/injection failures, A2A tasks/idempotency and disabled spending/live
paths. PostgreSQL CAS integration uses a dedicated test URL; absent URL skips.

Official MCP 2.3.0 client initialization, discovery and tool call pass locally;
official A2A 0.3.22 validates discovery cards and exchanges send/poll messages
through its JSON-RPC transport. These use ASGI HTTP against the real application
logic, not mocked protocol responses. Deployed external peers remain untested.

E2E starts isolated synthetic API 8001 and UI 3002; ignored `work/e2e` holds only
test tokens/database. Desktop/mobile cases navigate all eight sections, check
page errors/overflow, authenticate verifier, create request, reject policy without
proof, switch holder, preview and enforce consent/wallet gates. A fictional
registry identifier enables local protocol construction with live calls disabled.
No fake wallet or successful ZK presentation is injected.

## Mandatory live gates: not passed

| Gate | Required evidence |
| --- | --- |
| Issuance | Four categories in a Testnet wallet with finalized registry transactions |
| Genuine ZK | Wallet presentation accepted by official crypto verifier; exact statements and fresh block/time |
| Negative paths | Modified proof, wrong challenge/issuer, replay, revoked/expired credential and wrong network rejected |
| Registry | Four registrations, wallet ownership evidence, finality, current owner/status and card hash agreement |
| Audit | Finalized exact randomized commitment event; no sensitive chain payload |
| MCP/A2A | Independent clients exchanging authenticated tools/tasks with identity/tenant checks |
| Deployment | PostgreSQL, container startup, migrations, TLS/auth/origins and hosting gRPC egress |

All mandatory gates must pass before core acceptance. Optional x402 may remain
disabled. Record genuine evidence without keys/randomness/real records. Builds
and protocol fixtures alone do not satisfy these gates.
