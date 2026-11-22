# Local demonstration protocol and security boundaries

The demo issues an Ed25519-signed JWT with VC-shaped claims using PyJWT.
The format is not verified for interoperability or conformance with any W3C
VC or presentation profile. A verifier creates a five-minute request with a
random nonce. The holder role previews the complete credential and explicitly
approves sharing. The server signs a presentation JWT using a separate demo
holder key. Verification requires the configured issuer and holder signatures,
issuer, subject, audience, request ID, nonce, time validity, the stored
credential and non-revoked status. A conditional database update atomically
consumes the request; subsequent attempts fail.

This is **not selective disclosure or zero knowledge**: the full credential is
shared. Both private keys are controlled by the same server and a shared bearer
token is not proof of an independent holder's identity or meaningful consent
in a real deployment. Requests are not independently signed. The status
registry is local and is not an authoritative external source. Failed attempts
are not comprehensively audited. The database and keys are not encrypted at
rest, there is no rate limiting, managed key lifecycle, multi-tenancy, TLS,
revocation list interoperability, privacy-preserving telemetry or secure
session management. Do not expose this service publicly or use real data.

Protocol work must use established standards and independently validated
libraries, define a threat model, verify real holder binding, and fail closed.
Concordium and any zero-knowledge proof require official supported flows and
must not be represented by this demonstration.
