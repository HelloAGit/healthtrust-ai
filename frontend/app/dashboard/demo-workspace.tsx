"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { DashboardDemo, demoProfiles, type DemoAction, type DemoProfile } from "../../lib/dashboard-demo";
import { credentialCategories } from "../../lib/analytics";
import { AnalyticsPanel, PolicyLab, ReadinessPanel } from "./insights";
import Tutorial from "./tutorial";
import "./demo-workspace.css";
import { useDemoWalletConnection, WalletConnectionPanel } from "./wallet-connection";

const tabs = ["Overview", "Analytics", "Credential Studio", "Proof Requests", "Agent Registry", "Agent Playground", "Governance Centre", "Audit Explorer", "Payments", "Tutorial"] as const;
type Tab = typeof tabs[number];
type Snapshot = ReturnType<DashboardDemo["snapshot"]>;
type Result = ReturnType<DashboardDemo["execute"]>;
const agents = ["credential", "verification", "compliance", "audit"];

export default function DemoWorkspace() {
  const liveConnection = useDemoWalletConnection();
  const demo = useRef<DashboardDemo | null>(null);
  const response = useRef<HTMLElement | null>(null);
  const [tab, setTab] = useState<Tab>("Overview");
  const [profile, setProfile] = useState<DemoProfile>("operator");
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [category, setCategory] = useState<string>(credentialCategories[0].key);
  const [requestId, setRequestId] = useState("");
  const [previewId, setPreviewId] = useState("");
  const [consent, setConsent] = useState(false);
  const [agent, setAgent] = useState("verification");
  const [preparedAgent, setPreparedAgent] = useState("");
  const [approved, setApproved] = useState(false);
  const [units, setUnits] = useState("100");
  const [recipient, setRecipient] = useState("demo-audit-agent");
  const [paymentKey, setPaymentKey] = useState("demo-payment-first-request");

  function instance() { demo.current ??= new DashboardDemo(profile); return demo.current; }
  function act(action: DemoAction, input: Record<string, unknown> = {}) {
    setError(""); setResult(null);
    try { const data = instance().execute(action, input); setSnapshot(instance().snapshot()); setResult(data); return data; }
    catch (e) { setError(e instanceof Error ? e.message : "Demo action could not run."); return null; }
  }
  function navigate(value: Tab) { setTab(value); setError(""); setResult(null); }
  function reset() {
    demo.current = new DashboardDemo("operator"); setProfile("operator"); setRequestId(""); setPreviewId(""); setConsent(false); setPreparedAgent(""); setApproved(false); setPaymentKey("demo-payment-first-request");
    act("load");
  }
  function requestForReview() {
    if (requestId) return requestId;
    const data = act("request", { category });
    const request = data && "request" in data ? data.request as { id: string } : null;
    if (request) setRequestId(request.id);
    return request?.id;
  }
  function createDraft() { act("draft", { category }); }
  const notice = result && "notice" in result ? String(result.notice) : "";
  const rows = snapshot?.credentials ?? [];
  const requests = snapshot?.requests ?? [];
  const events = snapshot?.events ?? [];

  return <div className="workspace demo-workspace">
    <nav className="sidebar" aria-label="Workspace navigation"><Link href="/" className="wordmark"><span className="brand-mark">H<span>+</span></span><span>HealthTrust<span className="brand-sub">SYNTHETIC DEMO</span></span></Link><div className="tenant-label">WORKSPACE</div><div className="tenant-name">Synthetic demonstration<small>Browser-only · no API required</small></div><div className="nav-items">{tabs.map((name, i) => <button key={name} aria-current={tab === name ? "page" : undefined} onClick={() => navigate(name)}><span className="nav-index" aria-hidden="true">{["◫", "◴", "▤", "◇", "⊞", "⌘", "⚙", "◷", "▱", "?"][i]}</span>{name}</button>)}</div><div className="sidebar-footer"><strong>Demo actions stay local</strong><small>No signatures, proofs or payments</small><Link href="/demo">Open the step-by-step journey ↗</Link></div></nav>
    <div className="workspace-body"><div className="topbar"><span>HealthTrust / <strong>{tab}</strong></span><div className="topbar-actions"><span className="network-tag">BROWSER DEMO</span><button disabled={liveConnection.status === "connecting"} onClick={liveConnection.connect}>{liveConnection.status === "connected" ? "CCD wallet connected" : liveConnection.status === "connecting" ? "Approve in wallet…" : "Connect CCD wallet"}</button></div></div><main className="workspace-main">
      <div className="workspace-heading"><div><div className="overline">INTERACTIVE SYNTHETIC WORKSPACE</div><h1>{tab}</h1><p>Press a button to explore its result. Demo actions load sample records automatically.</p></div><span className="source-pill sample">SIMULATED · NOT LIVE</span></div>
      <div className="notice-strip"><span>ⓘ</span><div><strong>All credential actions on this page are demonstrations.</strong> Fixed fictional data stays in browser memory. No real credential, ZK proof, registration, transaction or payment is created. Switch Workspace mode for live integrations.</div></div>
      <WalletConnectionPanel connection={liveConnection}/>
      <section className="session-bar demo-session" aria-label="Demo session"><label>Demo role profile<select aria-label="Demo role profile" value={profile} onChange={e => { const next = e.target.value as DemoProfile; setProfile(next); demo.current?.setProfile(next); setSnapshot(demo.current?.snapshot() ?? null); setPreviewId(""); setConsent(false); setResult(null); setError(""); }}>{demoProfiles.map(value => <option key={value} value={value}>{value === "operator" ? "Guided operator — all demo roles" : `Synthetic ${value}`}</option>)}</select></label><button onClick={() => act("load")}>Load workspace</button><button className="quiet" onClick={reset}>Reset demo</button><button className="quiet" onClick={() => act("wallet-connect")}>Simulate wallet connection</button><span>{snapshot ? `${rows.length} synthetic credentials · ${requests.length} demo requests` : "No token needed"}</span></section>
      {error && <div className="feedback error" role="alert">{error}</div>}
      {result && <div className="feedback demo-result-notice" role="status"><div><strong>Demo result ready.</strong><p>{notice}</p></div><button className="quiet" onClick={() => response.current?.scrollIntoView({ behavior: "auto", block: "start" })}>View result ↓</button></div>}

      {tab === "Overview" && <><div className="metric-grid">{[["Demo credentials", snapshot ? rows.length : "—"], ["Demo proof requests", snapshot ? requests.length : "—"], ["Illustrated reviews", snapshot ? requests.filter(row => row.state === "demo-reviewed").length : "—"], ["Specialist demo agents", 4]].map(([label, count]) => <article className="metric" key={label}><span>{label}</span><strong>{count}</strong><small>Browser simulation only</small></article>)}</div><div className="tutorial-teaser"><div><span className="chart-kicker violet">START WITH ONE CLICK</span><h2>Load, create, review and inspect</h2><p>Load workspace seeds four fictional drafts. Create draft also works immediately.</p></div><button onClick={() => navigate("Credential Studio")}>Open Credential Studio →</button></div><AnalyticsPanel session={snapshot} sessionKind="demo" compact/><div className="actions demo-shortcuts"><button onClick={() => navigate("Tutorial")}>Start quick tutorial →</button><button className="quiet" onClick={() => navigate("Proof Requests")}>Try disclosure & consent →</button></div></>}
      {tab === "Analytics" && <><AnalyticsPanel session={snapshot} sessionKind="demo"/><div className="content-grid"><PolicyLab/><ReadinessPanel demo apiConfigured={Boolean(snapshot)} authenticated={Boolean(snapshot)} walletConnected={Boolean(snapshot?.wallet_illustrated)} issuerConfigured={Boolean(snapshot)}/></div></>}
      {tab === "Tutorial" && <Tutorial demo onNavigate={navigate}/>}

      {tab === "Credential Studio" && <section className="surface"><h2>Create a synthetic demo draft</h2><p>Choose a category and press Create draft. Load workspace is optional; no API token is needed.</p><div className="form-grid"><label>Credential category<select aria-label="Credential category" value={category} onChange={e => setCategory(e.target.value)}>{credentialCategories.map(item => <option key={item.key} value={item.key}>{item.label}</option>)}</select></label><label>Synthetic holder<input value="synthetic-holder" readOnly/></label></div><button onClick={createDraft}>Create draft</button><div className="demo-helper">Next: add a draft to the demo wallet, then open Proof Requests for consent and an illustrated presentation.</div><h2>Synthetic credentials in this workspace</h2>{rows.length ? rows.map(row => <div className="record" key={row.id}><div><strong>{row.attributes.category}</strong><small>{row.id} · {row.state}</small></div><div className="actions"><button onClick={() => { act("wallet-add", { id: row.id }); }}>Add to demo wallet</button><button className="quiet" onClick={() => act("credential-status", { id: row.id })}>Check demo status</button></div></div>) : <p>No drafts yet. Press Create draft or Load workspace to see results.</p>}</section>}

      {tab === "Proof Requests" && <div className="content-grid"><section className="surface"><h2>Create a demo disclosure request</h2><label>Proof category<select aria-label="Proof category" value={category} onChange={e => setCategory(e.target.value)}>{credentialCategories.map(item => <option key={item.key} value={item.key}>{item.label}</option>)}</select></label><button onClick={() => { const data = act("request", { category }); if (data && "request" in data) setRequestId((data.request as { id: string }).id); setPreviewId(""); setConsent(false); }}>Create five-minute request</button><label>Demo request<select aria-label="Demo request" value={requestId} onChange={e => { setRequestId(e.target.value); setPreviewId(""); setConsent(false); }}><option value="">Create or use latest demo request</option>{requests.map(row => <option key={row.id} value={row.id}>{row.id} · {row.state}</option>)}</select></label><button className="quiet" onClick={() => { const id = requestForReview(); if (id) act("policy", { id }); }}>Evaluate technical policy</button></section><section className="surface"><h2>Preview and approve synthetic disclosure</h2><p>Preview creates a sample request if needed. No attributes leave this browser.</p><button onClick={() => { const id = requestForReview(); if (!id) return; const data = act("preview", { id }); if (data) { setPreviewId(id); setConsent(false); } }}>Preview requested disclosure</button>{previewId && <><p className="demo-helper">Fictional claims: synthetic marker, selected category and BLS training. Add a matching credential to the demo wallet before presenting.</p><label className="checkbox"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)}/> I approve this simulated disclosure only</label><button disabled={!consent} onClick={() => { const data = act("present", { id: previewId, consent }); if (data) { setPreviewId(""); setConsent(false); } }}>Simulate wallet presentation</button></>}<p className="small-note">This demonstrates the workflow, not zero-knowledge verification. Live proof generation stays in Live Testnet mode.</p></section></div>}

      {tab === "Agent Registry" && <><section className="surface"><h2>Explore demo registry capabilities</h2><p>These buttons show local examples. The official MCP service and chain are not contacted.</p><div className="actions"><button onClick={() => act("discover")}>Explore demo MCP tools</button><button className="quiet" onClick={() => act("network")}>View demo contract setup</button></div></section><div className="agent-grid">{agents.map(value => <section className="surface" key={value}><span className="agent-icon">⌘</span><h2>{value[0].toUpperCase() + value.slice(1)} Agent</h2><p>Demo only · not registered on-chain</p><button className="quiet" onClick={() => act("card", { agent: value })}>Inspect demo agent card</button><button onClick={() => { const data = act("prepare-registration", { agent: value }); if (data) setPreparedAgent(value); }}>Prepare registration</button></section>)}</div><section className="surface"><h2>Review a demo registration</h2><label>Registry agent<select aria-label="Registry agent" value={agent} onChange={e => setAgent(e.target.value)}>{agents.map(value => <option key={value}>{value}</option>)}</select></label><p>{preparedAgent ? `A local registration example was prepared for the ${preparedAgent} agent. No wallet signature is involved.` : "Prepare a registration above before illustrating its next step."}</p><div className="actions"><button onClick={() => act("register", { agent: preparedAgent || agent })}>Simulate registration</button><button className="quiet" onClick={() => act("registry-status", { agent: preparedAgent || agent })}>Inspect demo registration status</button></div></section></>}

      {tab === "Agent Playground" && <><section className="surface"><h2>Run a demo agent task</h2><p>Structured tasks run in this browser. No external A2A transport or LLM is used.</p><label>Demo agent<select aria-label="Demo agent" value={agent} onChange={e => setAgent(e.target.value)}>{agents.map(value => <option key={value}>{value}</option>)}</select></label><div className="actions"><button onClick={() => act("agent-task", { agent, category, id: requestId || undefined })}>Run demo task</button><button className="quiet" onClick={() => { setError(""); setResult({ mode: "browser-demo", synthetic_only: true, cryptographic_verification: "not-performed", on_chain_transaction: null, human_review_required: true,
          notice: "Static explanation shown. No Anthropic request was made.", explanation: `${agent} Agent: inspect the supplied synthetic workflow. No genuine proof, registry observation or finalized transaction has been established. Human review remains required.`, model_called: false } as Result); }}>Generate demo explanation</button></div><p className="small-note">For real Anthropic explanations, switch Workspace mode to Live Testnet and open Agent Playground. Your private explanation token is used there.</p></section></>}

      {tab === "Governance Centre" && <section className="surface"><h2>Inspect the demo controls</h2><p>All input choices are synthetic. Demo actions cannot sign, send money, change live policies or make employment, clinical or eligibility decisions.</p><button onClick={() => act("governance")}>Run governance demo checks</button><p className="small-note">A local scenario report is not a compliance certification.</p></section>}

      {tab === "Audit Explorer" && <section className="surface"><h2>Browser-only audit examples</h2><p>These synthetic event references are held in memory. They are not encrypted production logs, hash commitments or real chain anchors.</p><div className="actions"><button onClick={() => act("audit-list")}>Load events</button><button className="quiet" onClick={() => act("audit-integrity")}>Inspect demo audit trail</button></div>{events.map(event => <div className="record" key={event.id}><div><strong>{event.action}</strong><small>{event.reference}</small><small>{event.anchor ? "Demo anchor reference prepared · no chain evidence" : "No real anchor exists"}</small></div><div className="actions"><button onClick={() => act("anchor", { id: event.id })}>Simulate anchor request</button><button className="quiet" onClick={() => act("anchor-status", { id: event.id })}>Inspect demo anchor</button></div></div>)}</section>}

      {tab === "Payments" && <section className="surface"><h2>Payment controls demo</h2><p>Real and Testnet payments remain disabled. Fictional credits have no monetary value. This example demonstrates recipient restrictions, limits, explicit approval and idempotency.</p><div className="form-grid"><label>Fictional credit amount<select aria-label="Fictional credit amount" value={units} onChange={e => { setUnits(e.target.value); setApproved(false); }}><option value="10">0.1 demo credits</option><option value="100">1 demo credit</option><option value="300">3 demo credits — limit failure example</option></select></label><label>Demo recipient<select aria-label="Demo recipient" value={recipient} onChange={e => { setRecipient(e.target.value); setApproved(false); }}><option value="demo-audit-agent">Demo Audit Agent</option><option value="demo-verification-agent">Demo Verification Agent</option><option value="unapproved-recipient">Unapproved recipient — failure example</option></select></label></div><p>Request key: <code className="demo-reference">{paymentKey}</code></p><p>Per-request limit: 2 fictional credits · Session budget: 5 · Used: {snapshot?.demo_credits_spent ?? 0}</p><button className="quiet" onClick={() => act("payment-quote", { units: Number(units), recipient, key: paymentKey })}>Preview demo quote</button><label className="checkbox"><input type="checkbox" checked={approved} onChange={e => setApproved(e.target.checked)}/> I approve this simulated charge only</label><div className="actions"><button disabled={!approved} onClick={() => act("payment-pay", { units: Number(units), recipient, key: paymentKey, approved })}>Create simulated receipt</button><button className="quiet" onClick={() => { setPaymentKey(`demo-payment-${crypto.randomUUID()}`); setApproved(false); setResult(null); setError(""); }}>New demo payment request</button></div><p className="small-note">Reusing a request key returns the same simulated receipt without deducting credits twice. Changed details require a new key.</p></section>}

      {result && <section className="surface response" ref={response} aria-live="polite"><div className="surface-header"><h2>Demo operation result</h2><span className="source-pill sample">BROWSER SIMULATION</span></div><p>{notice}</p><pre>{JSON.stringify(result, null, 2)}</pre></section>}
      <footer className="workspace-footer"><span>Synthetic demo · data is discarded on reset, mode switch or reload</span><span>No real verification or payments</span></footer>
    </main></div>
  </div>;
}
