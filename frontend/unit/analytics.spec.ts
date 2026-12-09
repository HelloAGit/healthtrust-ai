import { test, expect } from "@playwright/test";
import { aggregateAnalytics, aggregateCsv, evaluateHypothesis, illustrativeDataset, type AnalyticsDataset } from "../lib/analytics";

const records: AnalyticsDataset = {
  credentials: [
    { state: "draft", attributes: { category: "mandatory-training" } },
    { state: "submitted", attributes: { category: "mandatory-training" } },
    { state: "finalized", attributes: { category: "professional-insurance" } },
    { state: "unrecognised", attributes: { category: "=PRIVATE_UNTRUSTED_LABEL" } },
  ],
  requests: [
    { state: "awaiting-consent", expires_at: 300, category: "mandatory-training" },
    { state: "awaiting-consent", expires_at: 5, category: "mandatory-training" },
    { state: "verified", expires_at: 5, category: "professional-insurance" },
    { state: "claimed-success", expires_at: 300 },
  ],
};
test("aggregation keeps unknown states separate and records historical proof checks", () => {
  const result = aggregateAnalytics(records, "all", 100);
  expect(result.credentialCount).toBe(4);
  expect(result.requestCount).toBe(4);
  expect(result.proofStates.map(item => item.value)).toEqual([1, 1, 1, 1]);
  expect(result.stages.map(item => item.value)).toEqual([1, 1, 0, 1, 1]);
  expect(result.mix.find(item => item.label === "Other categories")?.value).toBe(1);
});
test("a category filter affects both credential and request totals", () => {
  const result = aggregateAnalytics(records, "mandatory-training", 100);
  expect(result.credentialCount).toBe(2);
  expect(result.requestCount).toBe(2);
  expect(result.proofStates[1].value).toBe(0);
  expect(result.mix).toEqual([{ label: "Training", value: 2, color: "#119e91" }]);
});
test("aggregate CSV excludes caller-provided values and distinguishes its source", () => {
  const result = aggregateAnalytics(records, "all", 100);
  const csv = aggregateCsv(result, "session");
  expect(csv).toContain("authenticated session snapshot");
  expect(csv).toContain('"Other categories","1"');
  expect(csv).not.toContain("PRIVATE_UNTRUSTED_LABEL");
  expect(csv).not.toContain("claimed-success");
  expect(aggregateCsv(result, "sample")).toContain("synthetic illustration");
});
test("illustrative analytics do not invent successful proof or finality observations", () => {
  const result = aggregateAnalytics(illustrativeDataset, "all", 100);
  expect(result.proofStates.find(item => item.label === "Historical proof checks")?.value).toBe(0);
  expect(result.stages.find(item => item.label === "Finality recorded")?.value).toBe(0);
});
test("even all hypothetical assumptions never establish credential verification", () => {
  const result = evaluateHypothesis({ consent: true, proof: true, issuer: true, fresh: true });
  expect(result).toEqual({ mode: "hypothetical-only", missing: [], human_review_required: true, credential_verified: false });
  expect(evaluateHypothesis({ consent: true, proof: false, issuer: true, fresh: false }).missing).toHaveLength(2);
});
