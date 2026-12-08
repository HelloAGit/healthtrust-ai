export const explanationAgents = ["credential", "verification", "compliance", "audit"] as const;
export const explanationScenarios = {
  "no-proof": {
    label: "No cryptographic proof available",
    facts: "Synthetic credential draft only. No wallet-generated presentation, verifier acceptance or finalized Testnet evidence exists. Deterministic outcome: insufficient evidence; human review required.",
  },
  "consent-required": {
    label: "Holder consent still required",
    facts: "A synthetic proof request is awaiting explicit holder consent. No presentation may be submitted. Deterministic outcome: blocked pending consent; no verification claim.",
  },
  "unanchored-audit": {
    label: "Audit commitment awaiting anchoring",
    facts: "A synthetic off-chain audit event has a randomized commitment. No successful finalized matching Concordium event was observed. Deterministic outcome: unanchored; no transaction confirmation.",
  },
} as const;
