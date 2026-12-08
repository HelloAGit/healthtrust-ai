"use client";
import { useEffect, useState } from "react";
import { explanationAgents, explanationScenarios } from "../../lib/explanation-scenarios";

type Explanation = { explanation: string; model: string; usage: { input_tokens?: number; output_tokens?: number } };

export default function AgentExplanation() {
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState("Checking Anthropic configuration…");
  const [token, setToken] = useState("");
  const [agent, setAgent] = useState<string>("verification");
  const [scenario, setScenario] = useState("no-proof");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Explanation | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/ai/explain", { signal: controller.signal, cache: "no-store" }).then(async response => {
      const data = await response.json();
      if (!response.ok) throw new Error("Status unavailable");
      setReady(data.ready === true);
      setStatus(data.ready === true ? "Configured · Anthropic connection not yet tested" : "Setup required · Anthropic key and explanation access token must be configured on the server");
    }).catch(() => { if (!controller.signal.aborted) setStatus("Anthropic configuration status unavailable"); });
    return () => controller.abort();
  }, []);

  function clearResult() { setResult(null); setError(""); }
  async function explain() {
    setBusy(true); clearResult();
    try {
      const response = await fetch("/api/ai/explain", { method: "POST", cache: "no-store",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ agent, scenario }), signal: AbortSignal.timeout(25_000) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Explanation unavailable");
      if (data.mode !== "live-anthropic" || data.advisory_only !== true || typeof data.explanation !== "string") throw new Error("Unexpected explanation response");
      setResult(data);
    } catch (e) { setError(e instanceof Error ? e.message : "Explanation unavailable"); }
    finally { setBusy(false); }
  }

  return <section className="surface" aria-label="Anthropic agent explanations">
    <h2>Live Anthropic explanations</h2>
    <p>{status}</p>
    <p>Explain a fixed synthetic scenario with Claude. This does not read your records, run an A2A task or change a credential decision. Only the selected scenario is sent to Anthropic.</p>
    <div className="form-grid">
      <label>Explanation agent<select aria-label="Explanation agent" value={agent} disabled={busy} onChange={e => { setAgent(e.target.value); clearResult(); }}>{explanationAgents.map(value => <option key={value} value={value}>{value}</option>)}</select></label>
      <label>Synthetic explanation scenario<select aria-label="Synthetic explanation scenario" value={scenario} disabled={busy} onChange={e => { setScenario(e.target.value); clearResult(); }}>{Object.entries(explanationScenarios).map(([value, item]) => <option key={value} value={value}>{item.label}</option>)}</select></label>
    </div>
    <label>AI explanation access token<input type="password" autoComplete="off" value={token} disabled={busy} onChange={e => { setToken(e.target.value); clearResult(); }} placeholder="Dedicated explanation token — never your Anthropic API key"/></label>
    <button disabled={!ready || !token || busy} onClick={explain}>{busy ? "Asking Anthropic…" : "Generate live explanation"}</button>
    <p className="small-note">The access token stays in page memory and authenticates this request. The Anthropic key stays on the server. AI text is advisory; cryptographic checks and human review remain required.</p>
    {error && <p className="error" role="alert">{error}</p>}
    {result && <div aria-live="polite"><h3>Anthropic response · advisory only</h3><p style={{ whiteSpace: "pre-wrap" }}>{result.explanation}</p><p className="small-note">Model: {result.model} · Input tokens: {result.usage.input_tokens ?? "unavailable"} · Output tokens: {result.usage.output_tokens ?? "unavailable"}</p></div>}
  </section>;
}
