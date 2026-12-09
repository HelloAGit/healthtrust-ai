/** Isolated browser demonstration. Never calls fetch, a wallet, MCP, A2A or a model. */
import { credentialCategories } from "./analytics";
export const demoProfiles = ["operator", "issuer", "holder", "verifier", "auditor", "governor"] as const;
export type DemoProfile = typeof demoProfiles[number];
export type DemoAction = "load" | "draft" | "wallet-connect" | "wallet-add" | "credential-status" | "request" | "preview" | "present" | "policy" | "discover" | "network" | "card" | "prepare-registration" | "register" | "registry-status" | "agent-task" | "audit-list" | "audit-integrity" | "anchor" | "anchor-status" | "governance" | "payment-quote" | "payment-pay";
export type DemoCredential = { id: string; state: string; holder_subject: string; validFrom: string; attributes: Record<string, string> };
export type DemoRequest = { id: string; state: string; category: string; expires_at: number; previewed: boolean; consent: boolean };
export type DemoEvent = { id: string; action: string; reference: string; timestamp: number; anchor: string | null };
const roles = ["issuer", "holder", "verifier", "auditor", "governor"];
const agentNames = ["credential", "verification", "compliance", "audit"];
const permissions: Partial<Record<DemoAction, string>> = { draft: "issuer", "wallet-add": "holder", request: "verifier", preview: "holder", present: "holder", policy: "verifier", discover: "governor", network: "governor", "prepare-registration": "governor", register: "governor", "registry-status": "governor", "audit-list": "auditor", "audit-integrity": "auditor", anchor: "auditor", "anchor-status": "auditor", governance: "governor", "payment-pay": "governor" };
const flags = { mode: "browser-demo", synthetic_only: true, cryptographic_verification: "not-performed", on_chain_transaction: null, human_review_required: true } as const;
export type DemoResult = Record<string, unknown> & typeof flags & { notice: string };

export class DashboardDemo {
  private credentials: DemoCredential[] = [];
  private requests: DemoRequest[] = [];
  private audit: DemoEvent[] = [];
  private registrations = new Map<string, { reference: string; prepared: boolean; illustrated: boolean }>();
  private receipts = new Map<string, { fingerprint: string; receipt: Record<string, unknown> }>();
  private spent = 0;
  private wallet = false;
  constructor(private profile: DemoProfile = "operator", private now = () => Date.now()) {
    for (const category of credentialCategories) this.createDraft(category.key);
    this.log("demo.workspace.created");
  }
  setProfile(profile: DemoProfile) {
    if (!demoProfiles.includes(profile)) throw new Error("Choose a listed synthetic demo role.");
    this.profile = profile;
  }
  snapshot() {
    return structuredClone({ ...flags, tenant: "Synthetic demonstration workspace", subject: `demo-${this.profile}`,
      roles: this.profile === "operator" ? roles : [this.profile], credentials: this.credentials, requests: this.requests,
      issuer_did: "demo:issuer:not-a-live-registry", schema_url: "", metadata_url: "",
      wallet_illustrated: this.wallet, events: this.audit, demo_credits_spent: this.spent / 100 });
  }
  private id(prefix: string) { return `demo-${prefix}-${crypto.randomUUID()}`; }
  private log(action: string) { this.audit.push({ id: this.id("event"), action, reference: this.id("audit-reference"), timestamp: Math.floor(this.now() / 1000), anchor: null }); }
  private require(role: string) { if (this.profile !== "operator" && this.profile !== role) throw new Error(`Demo role denied. Choose the ${role} profile or the guided operator profile.`); }
  private category(input: unknown) {
    const category = input ?? credentialCategories[0].key;
    if (!credentialCategories.some(item => item.key === category)) throw new Error("Choose a listed synthetic credential category.");
    return String(category);
  }
  private createDraft(category: string) {
    const row = { id: this.id("credential"), state: "draft", holder_subject: "synthetic-holder", validFrom: new Date(this.now()).toISOString(),
      attributes: { synthetic: "true", category, specialty: "Cardiology", registration_status: "active", training: "BLS" } };
    this.credentials.push(row); return row;
  }
  private request(id?: unknown) {
    const item = id ? this.requests.find(row => row.id === id) : this.requests.at(-1);
    if (!item) throw new Error("Create a demo proof request first.");
    return item;
  }
  execute(action: DemoAction, input: Record<string, unknown> = {}): DemoResult {
    if (permissions[action]) this.require(permissions[action]!);
    const result = (value: object, notice: string): DemoResult => structuredClone({ ...value, ...flags, notice });
    if (action === "load") return result(this.snapshot(), "Synthetic records and your selected demo role are ready. No API connection was used.");
    if (action === "draft") {
      if (Object.keys(input).some(key => key !== "category")) throw new Error("Demo drafts accept fixed synthetic categories only, not personal records.");
      const credential = this.createDraft(this.category(input.category)); this.log("demo.credential.draft");
      return result({ credential }, "Synthetic draft created. Select Add to demo wallet to continue.");
    }
    if (action === "wallet-connect") { this.wallet = true; return result({ wallet: "simulated-browser-wallet", ownership: "not-verified" }, "Demo wallet illustrated. No extension, private key or signature was used."); }
    if (action === "wallet-add" || action === "credential-status") {
      const row = input.id ? this.credentials.find(item => item.id === input.id) : this.credentials.at(-1);
      if (!row) throw new Error("Choose a synthetic draft in this demo workspace.");
      if (action === "wallet-add") { row.state = "demo-wallet-added"; this.wallet = true; this.log("demo.credential.wallet-added"); }
      return result({ credential: row, finalized: false, chain_evidence: null }, action === "wallet-add" ? "Added to the simulated wallet. No signed credential was issued." : "Demo status displayed. No blockchain transaction exists, so finality is not confirmed.");
    }
    if (action === "request") {
      const row = { id: this.id("request"), state: "awaiting-consent", category: this.category(input.category), expires_at: Math.floor(this.now() / 1000) + 300, previewed: false, consent: false };
      this.requests.push(row); this.log("demo.proof.requested");
      return result({ request: row }, "Demo request created. Preview the disclosure, then explicitly approve the simulated presentation.");
    }
    if (["preview", "present", "policy"].includes(action)) {
      const row = this.request(input.id);
      if (action === "preview") {
        row.previewed = true;
        return result({ request: row, requested_disclosure: { synthetic: true, category: row.category, training: "BLS" }, consent_required: true }, "Review these fictional attributes before approving. No disclosure was sent anywhere.");
      }
      if (action === "present") {
        if (row.state === "demo-reviewed") throw new Error("Demo replay rejected: this request has already been illustrated.");
        if (row.expires_at <= this.now() / 1000) throw new Error("Demo request expired. Create a fresh request.");
        if (!row.previewed || input.consent !== true) throw new Error("Preview the request and explicitly approve the demo disclosure first.");
        if (!this.credentials.some(item => item.attributes.category === row.category && item.state === "demo-wallet-added")) throw new Error("Add a synthetic credential of this category to the demo wallet first in Credential Studio.");
        row.consent = true; row.state = "demo-reviewed"; this.log("demo.presentation.illustrated");
        return result({ request: row, credential_verified: false }, "Consented presentation workflow illustrated. No ZK proof was generated or verified.");
      }
      return result({ simulated_workflow_ready: row.state === "demo-reviewed" && row.expires_at > this.now() / 1000,
        technical_checks_satisfied: false, eligibility_decision: null, request: row }, "Demo policy explanation only. Genuine technical verification is not established; human review is required.");
    }
    if (action === "discover") return result({ illustrative_tools: ["agent discovery", "registration preparation", "status inspection"], remote_endpoint_contacted: false }, "Illustrative MCP capabilities shown. The official MCP service was not contacted.");
    if (action === "network") return result({ intended_live_network: "Concordium Testnet", actual_network_used: "none", registry_contract: null }, "A live registry contract must be discovered and checked before any real signing.");
    if (["card", "prepare-registration", "register", "registry-status"].includes(action)) {
      const agent = String(input.agent ?? "verification");
      if (!agentNames.includes(agent)) throw new Error("Choose one of the four demo agents.");
      if (action === "card") return result({ card: { name: `${agent} Agent`, services: ["illustrative MCP", "illustrative A2A"], active_on_chain: false } }, "Demo agent card shown. No real registration or metadata integrity proof is claimed.");
      if (action === "prepare-registration") this.registrations.set(agent, { reference: this.id("registration"), prepared: true, illustrated: false });
      const registration = this.registrations.get(agent);
      if (action === "register") {
        if (!registration?.prepared) throw new Error("Prepare and review the demo registration first.");
        registration.illustrated = true; this.log("demo.agent.registration-illustrated");
      }
      return result({ agent, registration: registration ?? null, registered_on_chain: false, ownership_verified: false }, "Registration workflow example only. No transaction, ownership proof or on-chain status was produced.");
    }
    if (action === "agent-task") {
      const agent = String(input.agent ?? "verification");
      if (!agentNames.includes(agent)) throw new Error("Choose a listed demo agent.");
      const operation = { credential: "draft", verification: "request", compliance: "policy", audit: "audit-integrity" }[agent] as DemoAction;
      if (operation === "policy" && !this.requests.length) this.execute("request", { category: input.category });
      const artifact = this.execute(operation, ["draft", "request"].includes(operation) ? { category: input.category } : { id: input.id });
      return result({ task: { id: this.id("task"), state: "completed-demo", agent, artifact }, transport_contacted: false }, "Structured agent task illustrated in this browser. No external A2A peer was contacted.");
    }
    if (["audit-list", "audit-integrity", "anchor", "anchor-status"].includes(action)) {
      const event = input.id ? this.audit.find(item => item.id === input.id) : this.audit.at(-1);
      if (action === "anchor") { if (!event) throw new Error("Load demo audit events first."); event.anchor = this.id("anchor-reference"); }
      return result({ events: this.audit, selected_event: event ?? null, integrity_verified: false, finalized: false, chain_evidence: null }, "Browser-only audit example. References are not cryptographic commitments and no real integrity or anchor confirmation is claimed.");
    }
    if (action === "governance") return result({ synthetic_inputs_only: true, external_signing: false, autonomous_eligibility_decisions: false, real_payments_enabled: false }, "Demo controls inspected. This is not a compliance certification or security assessment.");
    if (action === "payment-quote" || action === "payment-pay") {
      const units = Number(input.units ?? 100);
      const recipient = input.recipient ?? "demo-audit-agent";
      if (!Number.isSafeInteger(units) || units < 1 || units > 200) throw new Error("Demo spending limit: at most 2 fictional credits per request.");
      if (!["demo-audit-agent", "demo-verification-agent"].includes(String(recipient))) throw new Error("Demo recipient restriction: this recipient is not allowed.");
      const key = String(input.key ?? ""); const fingerprint = `${units}:${recipient}`;
      const existing = this.receipts.get(key);
      if (action === "payment-pay" && input.approved !== true) throw new Error("Explicit approval of the simulated charge is required.");
      if (action === "payment-pay" && existing) {
        if (existing.fingerprint !== fingerprint) throw new Error("Demo idempotency conflict: use a new request key for changed payment details.");
        return result({ receipt: existing.receipt, idempotent_replay: true, spent_credits: this.spent / 100 }, "Existing simulated receipt returned; no additional fictional credits were deducted.");
      }
      if (this.spent + units > 500) throw new Error("Demo session budget of 5 fictional credits would be exceeded.");
      if (action === "payment-quote") return result({ credits: units / 100, recipient, per_request_limit: 2, remaining_session_credits: (500 - this.spent) / 100, payment_sent: false }, "Fictional credit quote only. No money or Testnet CCD can be spent.");
      if (!key.startsWith("demo-payment-") || key.length > 100) throw new Error("Use a demo payment request key.");
      this.spent += units; const receipt = { id: this.id("receipt"), credits: units / 100, recipient, payment_sent: false, value: "fictional credits only" };
      this.receipts.set(key, { fingerprint, receipt }); this.log("demo.payment.receipt-illustrated");
      return result({ receipt, spent_credits: this.spent / 100 }, "Simulated receipt created. No payment, token transfer or payment authorization exists outside this browser.");
    }
    throw new Error("Unsupported demo action.");
  }
}
