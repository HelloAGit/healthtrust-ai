# Agent registry

Four A2A cards and canonical documents at `/agents/{agent}/registration.json`
describe local agents. Registration documents include public service URLs,
an empty registration list and explicit unregistered Testnet metadata. No clinician
records or keys are included. Sorted compact UTF-8 bytes are served and hashed
without reformatting.

A governor supplies the connected public sender and the deployment's exact HTTPS
card URI. Official MCP builds parameters and discovers current Testnet contracts.
Browser independently serializes against the contract's embedded schema,
compares to MCP hex, simulates, then asks the wallet to sign. Zero CCD is transferred;
the 10,000 execution-energy cap and network fees are reviewed in the wallet.
Unavailable services or incompatible schemas stop signing.

After submission, read finalized outcome and obtain the token ID from chain or
explorer. `/v2/registry/{agent}/status` calls Testnet `agent_of` and compares
owner, active status, exact URI and metadata hash. Timestamped observations are
encrypted. Explicit refresh provides status monitoring, not a continuous guarantee.

Ownership comparison establishes which account owns the NFT, not whether the
HTTP caller controls it. Registration itself is wallet-signed. A reusable wallet
ownership challenge and organization enrollment ceremony are still needed.
Supplied token IDs, cards, hashes or stale snapshots cannot produce badges.

No project agent has recorded live registration evidence. The local registration
format also needs independent CIS-8004 card conformance tests before claiming
ecosystem interoperability. Validate against current official tool-generated
card format for public publication.

References: [CIS-8004](https://proposals.concordium.com/CIS/cis-8004.html),
[official flow](https://docs.concordium.com/en/mainnet/how-to/integrations/agent-registry.html).
