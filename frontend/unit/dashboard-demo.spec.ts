import { test, expect } from "@playwright/test";
import { DashboardDemo } from "../lib/dashboard-demo";

test("demo load and draft work without tokens and snapshots cannot mutate internal state", () => {
  const demo = new DashboardDemo();
  expect(demo.snapshot().credentials).toHaveLength(4);
  expect(demo.execute("load").mode).toBe("browser-demo");
  demo.snapshot().credentials[0].state = "finalized";
  expect(demo.snapshot().credentials[0].state).toBe("draft");
  demo.execute("draft", { category: "mandatory-training" });
  expect(demo.snapshot().credentials).toHaveLength(5);
  expect(() => demo.execute("draft", { category: "mandatory-training", patient_name: "PRIVATE" })).toThrow("not personal records");
});
test("demo roles cannot change permissions beyond the isolated demonstration", () => {
  const demo = new DashboardDemo("issuer");
  demo.execute("draft");
  expect(() => demo.execute("audit-list")).toThrow("Demo role denied");
  demo.setProfile("auditor");
  expect(demo.execute("audit-list").cryptographic_verification).toBe("not-performed");
  expect(() => demo.execute("draft")).toThrow("Demo role denied");
});
test("demo presentation requires a matching wallet entry, preview and explicit consent; replay is rejected", () => {
  const demo = new DashboardDemo();
  demo.execute("request");
  expect(() => demo.execute("present", { consent: true })).toThrow("Preview");
  demo.execute("preview");
  expect(() => demo.execute("present", { consent: false })).toThrow("explicitly approve");
  expect(() => demo.execute("present", { consent: true })).toThrow("demo wallet first");
  demo.execute("wallet-add", { id: demo.snapshot().credentials[0].id });
  const result = demo.execute("present", { consent: true });
  expect(result.credential_verified).toBe(false);
  expect(result.on_chain_transaction).toBe(null);
  expect(() => demo.execute("present", { consent: true })).toThrow("replay rejected");
  expect(demo.execute("policy")).toMatchObject({ simulated_workflow_ready: true, technical_checks_satisfied: false, eligibility_decision: null });
});
test("expired demo requests remain unusable", () => {
  let time = 1_000_000;
  const demo = new DashboardDemo("operator", () => time);
  demo.execute("request"); demo.execute("preview"); demo.execute("wallet-add", { id: demo.snapshot().credentials[0].id });
  time += 300_001;
  expect(() => demo.execute("present", { consent: true })).toThrow("expired");
  expect(demo.execute("policy").technical_checks_satisfied).toBe(false);
});
test("registry and audit examples never confirm on-chain state or ordinary references as cryptographic commitments", () => {
  const demo = new DashboardDemo();
  expect(() => demo.execute("register", { agent: "audit" })).toThrow("Prepare");
  demo.execute("prepare-registration", { agent: "audit" });
  expect(demo.execute("register", { agent: "audit" })).toMatchObject({ registered_on_chain: false, ownership_verified: false });
  expect(demo.execute("anchor")).toMatchObject({ integrity_verified: false, finalized: false, chain_evidence: null });
  expect(demo.snapshot().events[0].reference).toMatch(/^demo-audit-reference-/);
});
test("each of the four demo agent tasks yields a structured local artifact", () => {
  const demo = new DashboardDemo();
  for (const agent of ["credential", "verification", "compliance", "audit"]) {
    expect(demo.execute("agent-task", { agent })).toMatchObject({ transport_contacted: false, task: { state: "completed-demo", agent } });
  }
});
test("fictional payments enforce approval, recipients and per-request limits", () => {
  const demo = new DashboardDemo();
  expect(() => demo.execute("payment-pay", { key: "demo-payment-1" })).toThrow("approval");
  expect(() => demo.execute("payment-quote", { units: 300 })).toThrow("limit");
  expect(() => demo.execute("payment-quote", { recipient: "unapproved" })).toThrow("not allowed");
  expect(demo.snapshot().demo_credits_spent).toBe(0);
});
test("payment idempotency does not double-deduct and rejects changed details", () => {
  const demo = new DashboardDemo();
  const data = { key: "demo-payment-1", approved: true, units: 100 };
  const first = demo.execute("payment-pay", data);
  expect(first).toMatchObject({ receipt: { payment_sent: false }, on_chain_transaction: null });
  expect(demo.execute("payment-pay", data)).toMatchObject({ receipt: first.receipt, idempotent_replay: true, spent_credits: 1 });
  expect(() => demo.execute("payment-pay", { ...data, units: 10 })).toThrow("idempotency conflict");
  expect(demo.snapshot().demo_credits_spent).toBe(1);
});
test("fictional session budget is bounded and a new workspace discards all activity", () => {
  const demo = new DashboardDemo();
  for (let i = 0; i < 5; i++) demo.execute("payment-pay", { key: `demo-payment-${i}`, approved: true });
  expect(() => demo.execute("payment-pay", { key: "demo-payment-extra", approved: true })).toThrow("session budget");
  const next = new DashboardDemo();
  expect(next.snapshot().demo_credits_spent).toBe(0);
  expect(next.snapshot().requests).toHaveLength(0);
});
