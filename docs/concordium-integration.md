# Concordium Testnet integration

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

The operator's native Testnet account is now configured through
`NEXT_PUBLIC_CONCORDIUM_OPERATOR_ADDRESS` in Vercel Production and Preview.
Its SDK checksum and account existence at a finalized Testnet block were checked
on 9 December 2026; see [public wallet evidence](evidence/concordium-wallet-profile.json).
Ownership remains unverified. Connecting that selected account is separate from
API authentication, issuer provisioning and credential verification.

Live calls default to disabled. Wallet operations compare selected genesis hash
with Testnet `4221332d34e1694168c2a0c0b3fd0f273809612cb13d000d5c2e00e85f50f796`
(Concordium web-sdk 12.1.0), again immediately before signing.

A diagnostic `contract_info(network=testnet)` read on 7 December 2026 returned
CIS-8004 `<12802,0>` and CIS-8 `<12801,0>`. These are observations, not hardcoded
transaction targets. Every registration plan discovers current contracts.
Normal HTTP clients encountered malformed chunk framing on the hosted MCP path;
a raw diagnostic JSON payload could be read. That does not demonstrate a working
normal MCP session or registration. No project transaction or successful ZK proof
has been recorded.

## Provision from scratch

1. Install the official Concordium Wallet for Web from official wallet docs.
   Select Testnet, create a Testnet identity/account and obtain faucet CCD through
   the wallet. Keep recovery material and private keys local.
2. Follow [Web3 ID issuer onboarding](https://docs.concordium.com/en/mainnet/how-to/web3-id/issuer.html)
   to deploy a Testnet credential registry. Publish the synthetic JSON schema and
   wallet display metadata on HTTPS. Configure the actual issuer registry DID.
   This frontend serves starter files at `/credentials/schema.json` and
   `/credentials/metadata.json`; use their deployed HTTPS URLs and validate them
   against the registry/wallet's actual configuration before issuing.
3. Run the operator-managed [official issuer service](https://github.com/Concordium/concordium-web3id/tree/main/services/web3id-issuer).
   Set `CONCORDIUM_WEB3ID_ISSUER_NETWORK=testnet`, Testnet node, registry address
   and local secret-file paths for its account and issuer key. Match the on-chain
   issuer public key. These files stay in a private issuer service/secret manager.
4. Firewall the generic issuer so only HealthTrust can submit requests; it does
   not implement your enrollment policy. Disable request-body/header logging.
5. Configure `WEB3ID_ISSUER_URL`, `WEB3ID_ISSUER_DID` in
   `did:ccd:testnet:sci:<index>:<subindex>/issuer/` form,
   `CREDENTIAL_SCHEMA_URL`, `CREDENTIAL_METADATA_URL`, `PUBLIC_API_URL`,
   `FRONTEND_ORIGIN`, and `CHAIN_READER_URL`.
6. Set `ENABLE_LIVE_TESTNET=true` after checking the issuer's node network. Draft
   as issuer, switch to intended holder, connect wallet and add the credential.
   Check transaction finality separately.

Provisioning needs a wallet owner. The repository does not silently create
real identities or upload keys to remote services.

## Proof verification

The fixed endpoint is `https://web3id-verifier.testnet.concordium.com/v0/verify`.
The official service checks crypto and active credential status at a finalized
block. HealthTrust independently checks challenge, issuer trust, exact statements
and freshness. Hosted verification trusts Concordium's service and node.
Self-hosting the official Rust verifier would require a reviewed configuration
extension; the current adapter intentionally pins the hosted Testnet URL.

## Transactions

- Issuance is signed by the private official issuer service; status comes from
  `/v0/status/{hash}`. Holder receives commitments, not issuer keys.
- Agent registration uses official MCP parameters. Browser fetches embedded
  module schema through wallet transport, reserializes returned JSON, compares
  bytes, simulates a zero-CCD update with capped execution energy, then asks wallet
  to sign. Missing schema, mismatched bytes or rejection prevents signing.
- Audit wallet `registerData` contains only the randomized 32-byte commitment.
- `/api/chain/{hash}` independently reads fixed Testnet gRPC, checks genesis and
  finalized outcome. Audit API also matches exact registered data and hash.

The readback route is read-only and public; configure hosting rate limits and
gRPC egress on port 20000. Unavailable nodes stay unconfirmed. No polling signs.

Record network, registry DID, category, submission hash, finalized block/outcome,
verifier block/time, exact statements and negative-path results for live acceptance.
Never publish randomness, keys or real records. Revocation/expiry must be tested
with official issuer tooling; a HealthTrust revocation-management UI remains missing.
