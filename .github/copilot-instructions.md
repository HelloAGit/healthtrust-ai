# Repository conventions

- Treat this repository as a synthetic-data technical demonstration, not a
  production healthcare system. Never add real personal records or secrets.
- Security-critical verification and eligibility decisions must be
  deterministic and fail closed; an AI response cannot override them.
- Do not describe filtering or signatures as zero-knowledge proofs or claim
  interoperability, compliance or an external integration without evidence.
- Require explicit holder consent and verify issuer trust, signatures, status,
  time, audience, nonce and replay before reporting verification success.
- Document limitations and add focused tests for security-relevant changes.
- Preserve tenant boundaries and enforce authorization server-side when
  tenancy and real identities are implemented.
