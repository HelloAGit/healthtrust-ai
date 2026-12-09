# Security and threat model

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

Synthetic only, no clinical data or autonomous eligibility decisions. Trust the
configured access-token issuer/public key, private issuer, official crypto
verifier and chain reader. Treat clients, tool inputs and remote metadata as
untrusted. Public platform hosting must exclude the legacy `/v1` server.

| Threat | Control | Residual risk |
| --- | --- | --- |
| Forged tokens | EdDSA allowlist, pinned key, issuer/audience/time/required claims | Production login, revocation/JWKS/key rotation and organization enrollment missing |
| Tenant/subject leakage | Signed tenant, scoped composite keys, subject checks | No database RLS or tenant-specific KMS |
| Role escalation | Shared per-operation checks across transports | Trusted token issuer must assign roles correctly |
| Proof forgery | Official crypto verifier plus exact challenge/issuer/statements/freshness | Hosted service trust; live acceptance untested |
| Replay/races | 256-bit challenge, short TTL, atomic version CAS | Wallet-to-person enrollment incomplete |
| Storage substitution/disclosure | Fernet encryption with bound tenant/kind/id envelope | Operational metadata visible; one deployment key; rotation/backup needed |
| Prompt injection | Fixed schemas/enums, extra fields rejected, no eval or LLM authority | Future LLM work needs separate untrusted-input evaluations |
| SSRF/tool abuse | Fixed remote URLs, operator-only issuer/reader config, redirects off | Operator config must remain private and network-restricted |
| Resource exhaustion | 200 KB streamed body limit, 150 KB proof limit, timeouts, process IP quota | Distributed limits and bounded streaming of all external responses remain needed |
| Duplicate issuance | Durable reservation, no automatic uncertain retry | Reconciliation tooling missing |
| False audit assurance | Random salts, commitments, chain data/outcome matching | Local checks cannot detect deletion/rollback; immutable checkpoints needed |
| Spending | x402 disabled; wallet confirms every blockchain submission | Testnet fees require wallet review |

Auth signing belongs to the identity provider; API holds only its public key.
The local generator discards its temporary signing key and creates eight-hour
synthetic role tokens. Wallet keys remain in the extension. Issuer secrets stay
in the private official service/secret manager. Storage keys belong in a secret
manager with tested rotation/backup; losing them makes stored records unreadable.
Never print environment contents into CI or support transcripts.

Bearer tokens remain in React memory, not localStorage or URLs. The paste-token
interface is for development. Production needs an OIDC/BFF session flow with
HttpOnly cookies and appropriate CSRF protection. CORS is not authorization.
Headers include no-sniff, frame denial, referrer policy and restricted device
permissions; a wallet-compatible CSP remains outstanding.

Run non-root, keep issuer/database private, use TLS and least-privilege DB
credentials, disable request-body logs and configure hosting request limits.
Dependency audits are point-in-time observations, not security certification.

Incident response: disable live calls, stop issuance, revoke tokens at the IdP,
isolate compromised services, preserve encrypted evidence/checkpoints, rotate
keys through a reviewed recovery plan and require human sign-off before reopening.

## Anthropic explanation controls

The explanation endpoint requires a distinct random bearer token, checked using
a timing-safe digest comparison. It accepts enumerated scenarios only and
rejects extra fields, oversized streams and foreign browser origins. No user
records or arbitrary prompts reach the model; it has no tools. Output is plain
text and cannot change verification, policy, permissions or consent. Server-only
API keys never appear in client configuration, model prompts or error responses.
The owner token is memory-only in the browser and must not be shared publicly.

Per-instance concurrency/cooldown/hourly limits, bounded output, a timeout and
disabled retries limit individual requests; they are not a distributed spending
cap. Configure provider budgets/rate limits. Multi-user access needs per-user
identity and durable shared quotas. Production credential authentication and
storage requirements are not relaxed by enabling this isolated demonstration.

## Browser demonstration boundary

The default synthetic workspace accepts only listed fictional categories and
profiles; it provides no real-person or clinical-record input. Its guided operator
profile has local demo permissions only and issues no API bearer credential.
All simulated results identify no cryptographic verification and no chain
transaction. Reference IDs are visibly demo-prefixed, not transaction hashes.

No network service or wallet is contacted by these demo actions. Consent and
fictional-credit approval are explicit. Replay, expiry, role denial, recipient
restrictions, per-request/session limits and idempotency conflicts are exercised
locally. Reset, reload or mode switching discards the in-memory state. Real
backend authentication, encrypted storage, signing and payment gates are not
weakened; live provisioning remains incomplete.
