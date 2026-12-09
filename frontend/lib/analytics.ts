export const credentialCategories = [
  { key: "professional-registration", label: "Registration", color: "#4968e9" },
  { key: "specialist-qualification", label: "Qualifications", color: "#8b5cda" },
  { key: "mandatory-training", label: "Training", color: "#119e91" },
  { key: "professional-insurance", label: "Insurance", color: "#e88a3d" },
] as const;
export type AnalyticsCredential = { state: string; attributes: { category?: string } };
export type AnalyticsRequest = { state: string; category?: string; expires_at: number };
export type AnalyticsDataset = { credentials: readonly AnalyticsCredential[]; requests: readonly AnalyticsRequest[] };
export type Series = { label: string; value: number; color: string }[];

// Illustrative records only. Deliberately contains no successful proof or finality claims.
export const illustrativeDataset: AnalyticsDataset = {
  credentials: credentialCategories.flatMap((category, index) => Array.from({ length: [14, 11, 9, 6][index] }, (_, i) => ({
    state: i < 6 ? "draft" : i < 10 ? "submitted" : "submission-unknown", attributes: { category: category.key },
  }))),
  requests: Array.from({ length: 26 }, (_, i) => ({ category: credentialCategories[i % 4].key,
    state: i < 22 ? "awaiting-consent" : "cancelled", expires_at: i < 16 ? 4_102_444_800 : 0 })),
};

export function aggregateAnalytics(dataset: AnalyticsDataset, category = "all", now = Date.now() / 1000) {
  const credentials = dataset.credentials.filter(row => category === "all" || row.attributes.category === category);
  const requests = dataset.requests.filter(row => category === "all" || row.category === category);
  const mix: Series = credentialCategories.filter(item => category === "all" || item.key === category).map(item => ({
    label: item.label, color: item.color, value: credentials.filter(row => row.attributes.category === item.key).length,
  }));
  if (category === "all") {
    const other = credentials.filter(row => !credentialCategories.some(item => item.key === row.attributes.category)).length;
    if (other) mix.push({ label: "Other categories", color: "#7b889b", value: other });
  }
  const proofStates: Series = [
    { label: "Awaiting consent", value: 0, color: "#5375ed" },
    { label: "Historical proof checks", value: 0, color: "#119e91" },
    { label: "Expired pending requests", value: 0, color: "#e88a3d" },
    { label: "Other request states", value: 0, color: "#9463d9" },
  ];
  for (const row of requests) {
    // Recorded verification remains historical even after the challenge expires.
    const index = row.state === "verified" ? 1 : row.state !== "awaiting-consent" ? 3 : row.expires_at <= now ? 2 : 0;
    proofStates[index].value++;
  }
  const stages: Series = [
    { label: "Draft", value: 0, color: "#8b5cda" },
    { label: "In progress", value: 0, color: "#4968e9" },
    { label: "Needs review", value: 0, color: "#e88a3d" },
    { label: "Finality recorded", value: 0, color: "#119e91" },
    { label: "Other stages", value: 0, color: "#7b889b" },
  ];
  for (const row of credentials) {
    const index = row.state === "draft" ? 0 : ["issuing", "submitted"].includes(row.state) ? 1 :
      ["submission-unknown", "rejected"].includes(row.state) ? 2 : row.state === "finalized" ? 3 : 4;
    stages[index].value++;
  }
  return { mix, proofStates, stages, credentialCount: credentials.length, requestCount: requests.length };
}

export function aggregateCsv(snapshot: ReturnType<typeof aggregateAnalytics>, source: "sample" | "session" | "demo") {
  // Only fixed labels and aggregate integers are exported: no IDs, attributes or token values.
  const rows = [["source", "chart", "category", "count"]];
  for (const [chart, series] of [["Credential mix", snapshot.mix], ["Request states", snapshot.proofStates], ["Issuance stages", snapshot.stages]] as const) {
    for (const item of series) rows.push([source === "sample" ? "synthetic illustration" : source === "demo" ? "browser demo workspace" : "authenticated session snapshot", chart, item.label, String(item.value)]);
  }
  return rows.map(row => row.map(cell => `"${cell.replaceAll('"', '""')}"`).join(",")).join("\r\n");
}

export const scenarioChecks = [
  { key: "consent", label: "Assume explicit holder consent", note: "The holder approves the exact disclosure." },
  { key: "proof", label: "Assume a valid wallet-generated proof", note: "A real journey requires official cryptographic verification." },
  { key: "issuer", label: "Assume a trusted issuer", note: "The issuer must match the configured registry." },
  { key: "fresh", label: "Assume fresh status and request binding", note: "Challenge, expiry, current status and replay checks must hold." },
] as const;
export type ScenarioAssumptions = Record<typeof scenarioChecks[number]["key"], boolean>;
export function evaluateHypothesis(assumptions: ScenarioAssumptions) {
  return { mode: "hypothetical-only" as const, missing: scenarioChecks.filter(item => assumptions[item.key] !== true).map(item => item.label),
    human_review_required: true as const, credential_verified: false as const };
}
