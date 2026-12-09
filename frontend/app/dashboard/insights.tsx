"use client";
import { useState } from "react";
import { aggregateAnalytics, aggregateCsv, credentialCategories, evaluateHypothesis, illustrativeDataset, scenarioChecks,
  type AnalyticsDataset, type ScenarioAssumptions, type Series } from "../../lib/analytics";
import "./insights.css";

function ChartLegend({ series }: { series: Series }) {
  return <ul className="chart-legend">{series.map(item => <li key={item.label}><span className="legend-label"><i style={{ background: item.color }}/>{item.label}</span><strong>{item.value}</strong></li>)}</ul>;
}

export function AnalyticsPanel({ session, compact = false, sessionKind = "authenticated" }: { session: AnalyticsDataset | null; compact?: boolean; sessionKind?: "authenticated" | "demo" }) {
  const [source, setSource] = useState<"sample" | "session">(sessionKind === "demo" ? "session" : "sample");
  const demo = sessionKind === "demo";
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState("category");
  const unavailable = source === "session" && !session;
  const snapshot = aggregateAnalytics(source === "sample" ? illustrativeDataset : session ?? { credentials: [], requests: [] }, category);
  const bars = sort === "count" ? [...snapshot.mix].sort((a, b) => b.value - a.value) : snapshot.mix;
  const maxMix = Math.max(1, ...bars.map(item => item.value));
  const maxStage = Math.max(1, ...snapshot.stages.map(item => item.value));
  let position = 0;
  const segments = snapshot.proofStates.filter(item => item.value).map(item => {
    const start = position; position += item.value / Math.max(1, snapshot.requestCount) * 100;
    return `${item.color} ${start}% ${position}%`;
  });

  function download() {
    const exportSource = source === "session" && demo ? "demo" : source;
    const url = URL.createObjectURL(new Blob([aggregateCsv(snapshot, exportSource)], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a"); link.href = url; link.download = `healthtrust-${exportSource}-aggregates.csv`; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <section className="insights-panel" aria-label="Credential analytics">
    <div className="insights-heading"><div><span className="overline">INSIGHTS, WITH CONTEXT</span><h2>Explore the credential landscape</h2><p>Understand the mix, follow requests and see where attention is needed.</p></div><span className={`source-pill ${source}`}>{source === "sample" ? "ILLUSTRATIVE · SYNTHETIC" : demo ? "DEMO WORKSPACE SNAPSHOT" : "AUTHENTICATED SNAPSHOT"}</span></div>
    <div className="insights-toolbar">
      <label>Chart data source<select aria-label="Chart data source" value={source} onChange={e => setSource(e.target.value as "sample" | "session")}><option value="sample">Synthetic illustration</option><option value="session" disabled={!session}>{demo ? "Demo workspace" : "Authenticated session"}</option></select></label>
      <label>Analytics category<select aria-label="Analytics category" value={category} onChange={e => setCategory(e.target.value)}><option value="all">All categories</option>{credentialCategories.map(item => <option key={item.key} value={item.key}>{item.label}</option>)}</select></label>
      {!compact && <label>Bar order<select aria-label="Bar order" value={sort} onChange={e => setSort(e.target.value)}><option value="category">Category order</option><option value="count">Highest count first</option></select></label>}
      {!compact && <button className="quiet" disabled={unavailable} onClick={download}>Export aggregate CSV ↓</button>}
    </div>
    <p className="analytics-provenance" role="note">{unavailable ? demo ? "Load the demo workspace or create a draft to populate these charts. No API connection is needed." : "Session no longer loaded. Sample data has not been substituted." : source === "sample" ? "Example counts only — not platform activity, verification results or Testnet confirmations." : demo ? "Records from your browser-only demo actions. No authenticated API, verified proof or finalized transaction is represented." : "Only records visible to your authenticated session. Historical checks are not current eligibility; refresh the workspace to update this snapshot."}</p>
    <div className="chart-grid">
      <figure className="chart-card"><figcaption><span className="chart-kicker blue">CREDENTIAL MIX</span><h3>Across four credential types</h3></figcaption><div className="horizontal-chart" role="img" aria-label={`Credential mix: ${bars.map(item => `${item.label} ${item.value}`).join(", ")}`}>
        {bars.map(item => <div className="bar-row" key={item.label}><div><span>{item.label}</span><strong>{item.value}</strong></div><div className="bar-track"><span style={{ width: `${item.value / maxMix * 100}%`, background: item.color }}/></div></div>)}
      </div><div className="chart-foot"><strong>{snapshot.credentialCount}</strong> {source === "sample" ? "illustrative credentials" : "session-visible credentials"}</div></figure>
      <figure className="chart-card"><figcaption><span className="chart-kicker violet">REQUEST LANDSCAPE</span><h3>Consent and recorded checks</h3></figcaption><div className="donut-layout"><div className="donut-chart" role="img" aria-label={`Request states: ${snapshot.proofStates.map(item => `${item.label} ${item.value}`).join(", ")}`} style={{ background: segments.length ? `conic-gradient(${segments.join(", ")})` : "#e8edf3" }}><div><strong>{snapshot.requestCount}</strong><span>requests</span></div></div></div><ChartLegend series={snapshot.proofStates}/></figure>
      <figure className="chart-card"><figcaption><span className="chart-kicker teal">ISSUANCE PIPELINE</span><h3>Where credentials stand</h3></figcaption><div className="column-chart" role="img" aria-label={`Issuance stages: ${snapshot.stages.map(item => `${item.label} ${item.value}`).join(", ")}`}>{snapshot.stages.map(item => <div className="chart-column" key={item.label}><strong>{item.value}</strong><div><span style={{ height: `${item.value / maxStage * 100}%`, background: item.color }}/></div><small>{item.label}</small></div>)}</div><p className="chart-caption">Submitted does not mean finalized. Inspect the underlying evidence.</p></figure>
    </div>
    {!compact && <details className="chart-data surface"><summary>Inspect accessible chart data</summary><div className="chart-table-wrap"><table><caption>Aggregate snapshot · {source === "sample" ? "synthetic illustration" : demo ? "browser demo workspace" : "authenticated session"}</caption><thead><tr><th>Chart</th><th>Category</th><th>Count</th></tr></thead><tbody>{[["Credential mix", snapshot.mix], ["Request states", snapshot.proofStates], ["Issuance stages", snapshot.stages]].flatMap(([name, series]) => (series as Series).map(item => <tr key={`${name}-${item.label}`}><td>{String(name)}</td><td>{item.label}</td><td>{item.value}</td></tr>))}</tbody></table></div></details>}
  </section>;
}

export function PolicyLab() {
  const [assumptions, setAssumptions] = useState<ScenarioAssumptions>({ consent: true, proof: false, issuer: true, fresh: true });
  const [preset, setPreset] = useState("missing-proof");
  const [result, setResult] = useState<ReturnType<typeof evaluateHypothesis> | null>(null);
  function selectPreset(value: string) {
    setPreset(value); setResult(null);
    setAssumptions({ consent: value !== "no-consent", proof: value !== "missing-proof", issuer: true, fresh: value !== "stale-status" });
  }
  return <section className="surface policy-lab" aria-label="Hypothetical policy lab"><div className="surface-header"><div><span className="chart-kicker violet">SCENARIO LAB</span><h2>Explore a technical policy</h2></div><span className="source-pill sample">HYPOTHETICAL ONLY</span></div><p>Change assumptions to understand the gates. This lab generates no proof, checks no credential and changes no policy or records.</p>
    <label>Policy scenario<select aria-label="Policy scenario" value={preset} onChange={e => selectPreset(e.target.value)}><option value="missing-proof">Missing wallet proof</option><option value="no-consent">Consent not given</option><option value="stale-status">Stale status or request</option><option value="human-review">All assumptions present</option><option value="custom" disabled>Custom assumptions</option></select></label>
    <div className="assumption-grid">{scenarioChecks.map(item => <label className="assumption" key={item.key}><input type="checkbox" checked={assumptions[item.key]} onChange={e => { setAssumptions({ ...assumptions, [item.key]: e.target.checked }); setPreset("custom"); setResult(null); }}/><span><strong>{item.label}</strong><small>{item.note}</small></span></label>)}</div>
    <button onClick={() => setResult(evaluateHypothesis(assumptions))}>Evaluate hypothetical scenario</button>
    {result && <div className="scenario-result" aria-live="polite"><h3>{result.missing.length ? "Scenario remains blocked" : "Scenario would proceed to human review"}</h3>{result.missing.length > 0 && <ul>{result.missing.map(item => <li key={item}>{item}</li>)}</ul>}<p>No credential was verified. No eligibility or employment decision was made.</p></div>}
  </section>;
}

export function ReadinessPanel({ apiConfigured, authenticated, walletConnected, issuerConfigured, demo = false }: { apiConfigured: boolean; authenticated: boolean; walletConnected: boolean; issuerConfigured: boolean; demo?: boolean }) {
  const signals = demo ? [
    { label: "Demo workspace loaded", present: apiConfigured, detail: "Synthetic records are available in this browser." },
    { label: "Demo role selected", present: authenticated, detail: "This role grants no API or wallet access." },
    { label: "Demo wallet illustrated", present: walletConnected, detail: "No real wallet connection or signature is implied." },
    { label: "Illustrative issuer profile", present: issuerConfigured, detail: "No live issuer registry was provisioned by this demonstration." },
  ] : [
    { label: "API configuration reported", present: apiConfigured, detail: "Database, encryption and identity settings must be in place." },
    { label: "Authenticated session loaded", present: authenticated, detail: "Use a valid role token; wallet connection does not grant API access." },
    { label: "Testnet wallet connected", present: walletConnected, detail: "Select your configured account and approve the connection." },
    { label: "Issuer identifier configured", present: issuerConfigured, detail: "A registry and private issuer service are still needed for issuance." },
  ];
  const count = signals.filter(item => item.present).length;
  return <section className="surface readiness-panel" aria-label="Setup checklist"><div className="surface-header"><div><span className="chart-kicker teal">YOUR NEXT MILESTONE</span><h2>Workspace setup checklist</h2></div><strong className="readiness-count">{count}<span> / 4 signals</span></strong></div><div className="readiness-track" role="progressbar" aria-label="Observed setup signals" aria-valuemin={0} aria-valuemax={4} aria-valuenow={count}><span style={{ width: `${count * 25}%` }}/></div><ul className="setup-signals">{signals.map(item => <li key={item.label}><span className={`signal-icon ${item.present ? "present" : "pending"}`} aria-hidden="true">{item.present ? "✓" : "○"}</span><div><strong>{item.label}</strong><small>{item.detail}</small></div><span className="signal-state">{item.present ? "Observed" : "Pending"}</span></li>)}</ul><p className="small-note">Configuration signals are not evidence of successful issuance, proof verification, registration or anchoring.</p></section>;
}
