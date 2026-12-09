# Honest demonstration

## Optional real connection segment

Show Connect CCD wallet, unlock Wallet for Web on Testnet and approve Connect.
Show the public address and explain: "This is a real wallet-reported connection;
the credential journey remains synthetic. We have not signed, verified a
credential or sent a transaction." If the extension is unavailable, show its
installation guidance or use Simulate wallet connection, explicitly as a local
illustration. Do not claim a mocked connection as live evidence.
See [wallet demo guide](live-wallet-demo.md).

Start the platform using README. Show Testnet labels and unconfirmed integrations,
all eight sections, deterministic agents, human governance and disabled payments.
In Live Testnet mode, counts come from authenticated API data. The default Synthetic demo has separately labelled browser-only records and actions.

Use `/demo` for the browser-only simulation described below. To exercise the
preserved local signed demo, select Local API mode and run its separate legacy
server. Say explicitly: signatures are not ZK proofs, and this sequence is not
Testnet. Inspect platform OpenAPI, MCP
tools and A2A cards. Show audit commitments as unanchored until readback exists.

After provisioning: draft as issuer, switch to targeted holder, connect Testnet
wallet, add credential and check node finality. Verifier requests predicates;
holder previews, consents and approves wallet proof. Inspect verifier block/time
and exact statements. Replay fails. Policy always requires human workforce review.

Prepare registration, inspect card URI/hash/contract, request wallet signing,
check finality and current owner/status/hash using minted token ID. Anchor one
randomized commitment and independently read its exact chain event.

If wallet, issuer, MCP or node is unavailable, show the error and limitation.
Never substitute fixtures in a live-labelled recording. Do not call the project
complete while gates remain open. Screenshots must exclude tokens and secrets.

## Browser-only credential journey

Open `/demo` and keep **Browser simulation** selected. The Issuer token,
Holder token and Verifier token dropdowns each offer an authorised synthetic
role, an access-denied example and an empty selection. These choices are demo
profiles, not authentication tokens, and grant no API access.

With authorised roles selected: Issue credential → View wallet → Create request
→ Preview claims → Approve sharing → Verify. The result explicitly identifies
browser simulation and says cryptographic verification was not performed.
Verify again to demonstrate replay rejection. Choose an access-denied role to
demonstrate a rejected action. Changing roles, switching modes or clicking Reset
journey clears the journey; reloading also discards its in-memory data.

This demonstration needs no backend, wallet, secrets or persistent storage. It
does not issue signed credentials, generate ZK proofs or submit transactions.
The separate Local API mode preserves custom token inputs for the existing
local signature demo. Hosted legacy API routes remain blocked.
