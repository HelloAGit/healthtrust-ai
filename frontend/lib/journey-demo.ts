/** Browser-only synthetic workflow. No signatures, ZK proofs or chain evidence. */
export type DemoRole = "issuer" | "holder" | "verifier";
export type DemoChoice = "authorised" | "denied" | "";
type Claims = { specialty: string; registration_status: string; training: string };
type DemoCredential = { credential_id: string; claims: Claims };
type DemoRequest = { request_id: string; credential_id: string; previewed: boolean; approved: boolean; consumed: boolean };

export class JourneyDemo {
  private credentials = new Map<string, DemoCredential>();
  private requests = new Map<string, DemoRequest>();

  call(role: DemoRole, choice: DemoChoice, path: string, method: string, data?: object): Record<string, unknown> {
    if (choice !== "authorised") throw new Error(`Simulated access denied: choose the authorised ${role} demo option.`);
    const response = (value: object) => ({
      ...value, mode: "browser-simulation", synthetic_only: true,
      cryptographic_verification: "not-performed", on_chain_transaction: null,
    });
    const requireRole = (expected: DemoRole) => {
      if (role !== expected) throw new Error("Simulated access denied: wrong role.");
    };
    if (path === "/v1/credentials" && method === "POST") {
      requireRole("issuer");
      // Only fixed fictional claims are generated; caller data is never retained.
      const credential = { credential_id: `demo-${crypto.randomUUID()}`, claims: {
        specialty: "Cardiology", registration_status: "active", training: "BLS",
      } };
      this.credentials.set(credential.credential_id, credential);
      return response({ ...credential, status: "synthetic-draft" });
    }
    if (path === "/v1/wallet" && method === "GET") {
      requireRole("holder");
      return response({ credentials: [...this.credentials.values()], wallet: "simulated-browser-wallet" });
    }
    if (path === "/v1/requests" && method === "POST") {
      requireRole("verifier");
      const credentialId = data && "credential_id" in data ? String(data.credential_id) : "";
      if (!this.credentials.has(credentialId)) throw new Error("Issue a synthetic credential first.");
      const request = { request_id: `demo-${crypto.randomUUID()}`, credential_id: credentialId,
        previewed: false, approved: false, consumed: false };
      this.requests.set(request.request_id, request);
      return response({ request_id: request.request_id, status: "awaiting-holder-consent" });
    }
    const match = /^\/v1\/requests\/([^/]+)\/(preview|approve|verify)$/.exec(path);
    if (!match) throw new Error("Unsupported simulation operation.");
    const request = this.requests.get(match[1]);
    if (!request) throw new Error("Unknown simulation request.");
    if (match[2] === "preview" && method === "GET") {
      requireRole("holder");
      request.previewed = true;
      return response({ request_id: request.request_id, disclosed_claims: this.credentials.get(request.credential_id)!.claims,
        disclosure: "all-claims", consent: "required" });
    }
    if (match[2] === "approve" && method === "POST") {
      requireRole("holder");
      if (!request.previewed) throw new Error("Preview the claims before approving sharing.");
      request.approved = true;
      return response({ request_id: request.request_id, consent: "approved-in-simulation" });
    }
    if (match[2] === "verify" && method === "POST") {
      requireRole("verifier");
      if (!request.approved) throw new Error("Explicit holder approval is required.");
      if (request.consumed) throw new Error("Simulated replay rejected: this request has already been used.");
      request.consumed = true;
      return response({ request_id: request.request_id, result: "simulated-workflow-passed",
        checks: ["authorised-demo-roles", "synthetic-credential-present", "holder-consent-recorded", "request-not-replayed"],
        notice: "Workflow illustration only. No credential signature, zero-knowledge proof or Testnet transaction was verified. Not an employment or eligibility decision." });
    }
    throw new Error("Unsupported simulation method.");
  }
}
