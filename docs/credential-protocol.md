# Credential protocol

## Separate profiles

Legacy `/v1` signs full credentials and presentations with Ed25519. This is
signature integrity within that demo, **not ZK**. Platform `/v2` uses Concordium
wallet presentations and the official Testnet cryptographic verifier, followed
by independent deterministic request/policy checks. Protocol fixtures are not proofs.

## Issuance

An issuer principal creates a draft for a holder subject. Categories cover
professional registration, specialist qualifications, mandatory training and
professional insurance. Restricted fictional enums and `synthetic=true` are
mandatory. No names, professional registration numbers or clinical fields exist.

The holder reviews the wallet add-credential request. The wallet generates a
fresh public credential key and invokes the API callback. The API reserves the
draft, calls the private official issuer service and returns signed commitments
and randomness directly to the wallet. Only encrypted draft/status metadata and
the transaction hash are stored. Submission is not finality. The status route
queries the issuer's node-backed endpoint and requires a finalized block and
explicit success boolean. Unknown submissions cannot be automatically reissued;
operator reconciliation tooling is still required.

## Consent and proof

1. Verifier creates a holder-bound five-minute request; server generates a fresh
   256-bit challenge and fixed statement list, bound to tenant/verifier/purpose.
2. Only the authenticated targeted holder can preview and submit. UI displays
   exact statements and requires consent before the wallet separately approves.
3. Membership proves synthetic marker, category and its configured condition.
   Optional specialty revelation is explicit. Singleton membership logically
   discloses that predicate's value; it hides other credential attributes.
4. Backend submits the presentation to the official crypto verifier. It requires
   matching challenge and exact statements, exactly one credential from the
   trusted registry, a block hash and fresh block time.
5. Backend rechecks expiry after the external call and atomically consumes the
   request. Wrong challenge, extra statements, wrong issuer and replay fail.

No signature, hash, filtered JSON or LLM answer substitutes for crypto proof
verification. Proof bodies are not persisted. Encrypted records retain consent
time, verified statements, block/time and presentation digest. A digest is an
integrity reference, not a proof.

API identity and wallet proof possession are separate trust factors. A production
enrollment ceremony binding a person's organizational identity to their wallet
is missing. Results therefore cannot establish professional identity or eligibility.

References: [create proofs](https://docs.concordium.com/en/mainnet/how-to/web3-id/create-proofs.html),
[issuer source](https://github.com/Concordium/concordium-web3id/tree/main/services/web3id-issuer),
[verifier source](https://github.com/Concordium/concordium-web3id/tree/main/services/web3id-verifier).
