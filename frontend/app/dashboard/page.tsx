"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { APIVerifiableCredential, CredentialProof, WalletApi } from "@concordium/browser-wallet-api-helpers";
import { anchorCommitment, issueToWallet, prove, registerAgent, testnetWallet, type RegistrationPlan, type Statement } from "../../lib/wallet";
import "./workspace.css";
import AgentExplanation from "./agent-explanation";
import { AnalyticsPanel, PolicyLab, ReadinessPanel } from "./insights";
import Tutorial from "./tutorial";
import DemoWorkspace from "./demo-workspace";

const api = process.env.NEXT_PUBLIC_API_URL || "/api/backend";
const expectedWallet = process.env.NEXT_PUBLIC_CONCORDIUM_OPERATOR_ADDRESS || "";
const externalEthereum = process.env.NEXT_PUBLIC_ETHEREUM_ADDRESS || "";
const tabs = ["Overview", "Analytics", "Credential Studio", "Proof Requests", "Agent Registry", "Agent Playground", "Governance Centre", "Audit Explorer", "Payments", "Tutorial"] as const;
const categories = ["professional-registration", "specialist-qualification", "mandatory-training", "professional-insurance"];
type Row = { id: string; state: string; attributes: Record<string, string>; holder_subject: string; validFrom: string };
type ProofRequest = { id: string; issuer: string; challenge: string; statement: Statement[]; state: string; expires_at: number; category?: string };
type Overview = { tenant: string; subject: string; roles: string[]; credentials: Row[]; requests: ProofRequest[]; issuer_did: string; schema_url: string; metadata_url: string };
type Audit = { id: string; commitment: string; action: string; timestamp: number; anchor: unknown };

export default function Dashboard() {
  const [mode, setMode] = useState<"demo" | "live">("demo");
  const [liveBusy, setLiveBusy] = useState(false);
  return <><section className="workspace-mode-switch" aria-label="Workspace mode selection"><label>Workspace mode<select aria-label="Workspace mode" disabled={liveBusy} value={mode} onChange={event => setMode(event.target.value as "demo" | "live")}><option value="demo">Synthetic demo — no setup required</option><option value="live">Live Testnet — authenticated integrations</option></select></label><p>{mode === "demo" ? "All workspace actions are local illustrations. Use Load workspace or Create draft to begin." : "Real integrations retain authentication, wallet approval and evidence checks. Synthetic healthcare claims only."}</p></section>{mode === "demo" ? <DemoWorkspace/> : <LiveDashboard onBusyChange={setLiveBusy}/>}</>;
}

function LiveDashboard({ onBusyChange }: { onBusyChange: (value: boolean) => void }) {
  const [tab, setTab] = useState<(typeof tabs)[number]>("Overview");
  const [token, setToken] = useState("");
  const [overview, setOverview] = useState<Overview | null>(null);
  const [wallet, setWallet] = useState<WalletApi | null>(null);
  const [account, setAccount] = useState("");
  const [category, setCategory] = useState(categories[0]);
  const [holder, setHolder] = useState("synthetic-holder");
  const [requestId, setRequestId] = useState("");
  const [preview, setPreview] = useState<ProofRequest | null>(null);
  const [consent, setConsent] = useState(false);
  const [reveal, setReveal] = useState(false);
  const [agent, setAgent] = useState("verification");
  const [agentToken, setAgentToken] = useState("");
  const [registrationPlan, setRegistrationPlan] = useState<RegistrationPlan | null>(null);
  const [audits, setAudits] = useState<Audit[]>([]);
  const [tx, setTx] = useState("");
  const [result, setResult] = useState<unknown>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [setupNotice, setSetupNotice] = useState("");
  const [apiConfigured, setApiConfigured] = useState(false);
  useEffect(() => { onBusyChange(busy); }, [busy, onBusyChange]);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${api}/health`, { signal: controller.signal, cache: "no-store" }).then(async r => {
      const data = await r.json();
      if (data.mode === "setup-required") setSetupNotice(data.notice || "Hosted API configuration is required.");
      else if (!r.ok) throw new Error("Health check failed");
      else if (data.network === "testnet") setApiConfigured(true);
    }).catch(() => { if (!controller.signal.aborted) setSetupNotice("API is not connected. Credential operations remain unavailable."); });
    return () => controller.abort();
  }, []);

  async function call(path: string, method = "GET", body?: unknown) {
    if (body && typeof body === "object" && "agent_uri" in body && typeof body.agent_uri === "string") {
      body = { ...body, agent_uri: new URL(body.agent_uri, window.location.origin).href };
    }
    const response = await fetch(`${api}${path}`, { method,
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body), cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(typeof data.detail === "string" ? data.detail : "Request failed");
    return data;
  }
  async function run(action: () => Promise<unknown>) {
    setBusy(true); setError(""); setResult(null);
    try { const data = await action(); setResult(data);
      if (data && typeof data === "object" && "parameter_hex" in data) setRegistrationPlan(data as RegistrationPlan);
    } catch (e) { setError(e instanceof Error ? e.message : "Operation failed"); }
    finally { setBusy(false); }
  }
  async function refresh() { const data = await call("/v2/overview"); setOverview(data); return data; }
  function navigate(value: (typeof tabs)[number]) { setTab(value); setError(""); setResult(null); }
  const can = (role: string) => Boolean(overview?.roles.includes(role));

  return <div className="workspace">
    <nav className="sidebar" aria-label="Workspace navigation">
      <Link href="/" className="wordmark"><span className="brand-mark">H<span>+</span></span><span>HealthTrust<span className="brand-sub">AI WORKFORCE TRUST</span></span></Link>
      <div className="tenant-label">WORKSPACE</div><div className="tenant-name">{overview?.tenant || "Synthetic hospital"}<small>Research environment</small></div>
      <div className="nav-items">{tabs.map((name, i) => <button key={name} aria-current={tab === name ? "page" : undefined} onClick={() => navigate(name)}><span className="nav-index" aria-hidden="true">{["◫", "◴", "▤", "◇", "⊞", "⌘", "⚙", "◷", "▱", "?"][i]}</span>{name}{name === "Payments" && <small>Optional</small>}</button>)}</div>
      <div className="sidebar-footer"><span className="status-dot"/> Concordium Testnet<small>Synthetic data only</small><Link href="/demo">Try the synthetic journey ↗</Link></div>
    </nav>
    <div className="workspace-body">
      <div className="topbar"><span>HealthTrust <span className="divider">/</span> <strong>{tab}</strong></span><div className="topbar-actions"><span className="network-tag">TESTNET</span><button className="quiet" disabled={busy} onClick={() => run(async () => {
        const connected = await testnetWallet(expectedWallet); setWallet(connected.wallet); setAccount(connected.account);
        connected.wallet.on("chainChanged", () => { setWallet(null); setAccount(""); setPreview(null); });
        connected.wallet.on("accountChanged", () => { setWallet(null); setAccount(""); setPreview(null); });
        connected.wallet.on("accountDisconnected", () => { setWallet(null); setAccount(""); });
        return { account: connected.account, network: "testnet", notice: "Wallet connected. Connection is not a credential verification." };
      })}>{account ? `${account.slice(0, 7)}…${account.slice(-5)}` : "Connect wallet"}</button></div></div>
      <main className="workspace-main">
        <div className="workspace-heading"><div><div className="overline">WORKFORCE CREDENTIAL OPERATIONS</div><h1>{tab}</h1><p>{tab === "Overview" ? "A clear view of credentials, proof requests and the evidence behind them." : "Synthetic credentials. Explicit consent. Evidence you can inspect."}</p></div><span className="environment">Development workspace</span></div>
        <div className="notice-strip"><span>ⓘ</span><div><strong>Evidence before assurance.</strong> Live verification requires a wallet-generated proof and Testnet readback. Technical checks always leave workforce decisions to people.</div></div>
        {setupNotice && <div className="feedback" role="status">{setupNotice} <Link href="/demo">Try the browser-only synthetic credential journey</Link> — no API connection needed.</div>}
        {expectedWallet && <div className="notice-strip">Configured Testnet operator: <code>{expectedWallet}</code> · Public address only; wallet control is checked when signing.</div>}
        {externalEthereum && <div className="notice-strip wallet-profile"><div><strong>External Ethereum wallet</strong><code>{externalEthereum}</code><span>Ownership unverified. A separate Concordium Testnet account is required for native signing; CIS-8 linking requires proof of control.</span></div></div>}
        <section className="session-bar" aria-label="API session"><label>Access token<input type="password" autoComplete="off" placeholder="Paste a local role token or configured IdP token" value={token} onChange={e => { setToken(e.target.value); setOverview(null); setPreview(null); setAudits([]); setResult(null); }}/></label><button disabled={busy || !token || Boolean(setupNotice)} onClick={() => run(refresh)}>Load workspace</button><span>{overview ? `${overview.subject} · ${overview.roles.join(", ")}` : "No authenticated session"}</span></section>

        {tab === "Overview" && <>
          <div className="metric-grid">{[["Credentials", overview?.credentials.length, "Visible to this session"], ["Proof requests", overview?.requests.length, "Bound to holder and verifier"], ["Verified proofs", overview?.requests.filter(r => r.state === "verified").length, "Historical checks; inspect freshness"], ["Specialist agents", 4, "Local agents · registration unconfirmed"]].map(([label, count, text]) => <article className="metric" key={label}><span>{label}</span><strong>{count ?? "—"}</strong><small>{text}</small></article>)}</div>
          <div className="tutorial-teaser"><div><span className="chart-kicker violet">NEW HERE?</span><h2>A brief guide to your first journey</h2><p>Explore the demo, ask an agent and understand the live Testnet milestones.</p></div><button onClick={() => navigate("Tutorial")}>Start quick tutorial →</button></div>
          <AnalyticsPanel session={overview} compact/>
          <div className="content-grid"><section className="surface"><div className="surface-header"><h2>Credential journey</h2><span className="subtle">CONSENT AT EVERY DISCLOSURE</span></div><ol className="journey"><li><span>01</span><div><h3>Create a synthetic credential</h3><p>Registration, qualifications, training or insurance.</p></div></li><li><span>02</span><div><h3>Store it in the holder’s wallet</h3><p>Issuer registers lifetime metadata on Testnet.</p></div></li><li><span>03</span><div><h3>Present only what is needed</h3><p>Prove predicates or explicitly reveal selected attributes.</p></div></li><li><span>04</span><div><h3>Review the evidence</h3><p>Cryptographic checks, technical policy and audit commitments.</p></div></li></ol><button onClick={() => navigate("Credential Studio")}>Open Credential Studio →</button></section>
          <section className="surface"><div className="surface-header"><h2>Integration readiness</h2></div><div className="readiness"><div><span>API session</span><strong>{overview ? "Authenticated" : "Not connected"}</strong></div><div><span>Concordium wallet</span><strong>{wallet ? "Connected · Testnet" : "Not connected"}</strong></div><div><span>Web3 ID issuer</span><strong>{overview?.issuer_did ? "Configured · inspect evidence" : "Setup required"}</strong></div><div><span>CIS-8004 registration</span><strong>Check on-chain status</strong></div><div><span>x402 payments</span><strong>Disabled</strong></div></div><p className="small-note">A configured integration is not evidence of a successful transaction.</p><a href="https://docs.concordium.com/en/mainnet/how-to/web3-id/index.html" target="_blank" rel="noreferrer">Read Concordium integration guide ↗</a></section></div>
          <section className="surface"><div className="surface-header"><h2>Recent proof requests</h2><button className="text-button" onClick={() => navigate("Proof Requests")}>View requests →</button></div>{overview?.requests.length ? <table><thead><tr><th>Request</th><th>Status</th><th>Expires</th></tr></thead><tbody>{overview.requests.slice(-5).map(r => <tr key={r.id}><td>{r.id}</td><td>{r.state}</td><td>{new Date(r.expires_at * 1000).toLocaleTimeString()}</td></tr>)}</tbody></table> : <div className="empty-state"><span>◇</span><h3>No requests loaded</h3><p>Load a session, then create a proof request to begin a consented verification.</p></div>}</section>
        </>}

        {tab === "Analytics" && <><AnalyticsPanel session={overview}/><div className="content-grid"><PolicyLab/><ReadinessPanel apiConfigured={apiConfigured} authenticated={Boolean(overview)} walletConnected={Boolean(wallet)} issuerConfigured={Boolean(overview?.issuer_did)}/></div></>}
        {tab === "Tutorial" && <Tutorial onNavigate={navigate}/>}

        {tab === "Credential Studio" && <section className="surface"><h2>Create a synthetic Web3 ID credential</h2><p>Claims are restricted to fictional examples. Requires a configured Testnet issuer registry.</p><div className="form-grid"><label>Credential category<select value={category} onChange={e => setCategory(e.target.value)}>{categories.map(c => <option key={c}>{c}</option>)}</select></label><label>Holder subject<input value={holder} onChange={e => setHolder(e.target.value)}/></label></div><button disabled={busy || !can("issuer")} onClick={() => run(async () => { const data = await call("/v2/credentials/drafts", "POST", { holder_subject: holder, credential: { synthetic: true, category } }); await refresh(); return data; })}>Create draft</button><h2>Credentials visible to this session</h2>{overview?.credentials.length ? overview.credentials.map(c => <div className="record" key={c.id}><div><strong>{c.attributes.category}</strong><small>{c.id} · {c.state}</small></div><div className="actions"><button disabled={busy || !wallet || !can("holder") || c.state !== "draft"} onClick={() => run(async () => {
          if (!wallet || !overview) return;
          const credential: APIVerifiableCredential = { $schema: "https://json-schema.org/draft/2020-12/schema", type: ["VerifiableCredential", "ConcordiumVerifiableCredential", "SyntheticHealthcareCredential"], issuer: overview.issuer_did, issuanceDate: c.validFrom, credentialSubject: { attributes: c.attributes }, credentialSchema: { id: overview.schema_url, type: "JsonSchema2023" } };
          const id = await issueToWallet(wallet, credential, { url: overview.metadata_url }, async holder_id => {
            const response = await call(`/v2/credentials/${c.id}/issue`, "POST", { holder_id }) as { credential: { proof: CredentialProof; randomness: Record<string, string> }; txHash: string };
            setTx(response.txHash); return { proof: response.credential.proof, randomness: response.credential.randomness };
          }); await refresh(); return { holder_id: id, notice: "Wallet accepted credential; check transaction finality separately." };
        })}>Add to wallet</button><button className="quiet" disabled={busy || !token} onClick={() => run(() => call(`/v2/credentials/${c.id}/status`))}>Check finality</button></div></div>) : <p>No credentials loaded.</p>}</section>}

        {tab === "Proof Requests" && <div className="content-grid"><section className="surface"><h2>Request a credential predicate</h2><label>Category<select value={category} onChange={e => setCategory(e.target.value)}>{categories.map(c => <option key={c}>{c}</option>)}</select></label><label>Holder subject<input value={holder} onChange={e => setHolder(e.target.value)}/></label><label className="checkbox"><input type="checkbox" checked={reveal} onChange={e => setReveal(e.target.checked)}/> Request specialty disclosure when not already proven</label><button disabled={busy || !can("verifier")} onClick={() => run(async () => { const data = await call("/v2/proof-requests", "POST", { holder_subject: holder, category, reveal_specialty: reveal }); setRequestId(data.id); await refresh(); return data; })}>Create five-minute request</button></section><section className="surface"><h2>Holder consent & presentation</h2><label>Request ID<input value={requestId} onChange={e => { setRequestId(e.target.value); setPreview(null); setConsent(false); }}/></label><button className="quiet" disabled={busy || !can("holder") || !requestId} onClick={() => run(async () => { const data = await call(`/v2/proof-requests/${requestId}`); setPreview(data); setConsent(false); return data; })}>Preview requested disclosure</button>{preview && <><pre>{JSON.stringify(preview.statement, null, 2)}</pre><label className="checkbox"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)}/> I consent to this purpose and these exact statements</label><button disabled={busy || !wallet || !consent} onClick={() => run(async () => { if (!wallet) return; const presentation = await prove(wallet, preview); const data = await call(`/v2/proof-requests/${preview.id}/present`, "POST", { consent: true, presentation }); setPreview(null); setConsent(false); await refresh(); return data; })}>Prove with wallet & verify</button></>}<p className="small-note">The wallet generates the proof. If verification fails or the service is unavailable, no success is reported.</p><button className="quiet" disabled={busy || !can("verifier") || !requestId} onClick={() => run(() => call("/v2/policies/evaluate", "POST", { request_id: requestId }))}>Evaluate technical policy</button></section></div>}

        {tab === "Agent Registry" && <><section className="surface"><h2>Concordium CIS-8004 registry</h2><p>Discover official tools and Testnet contract configuration. Prepared registration payloads require wallet review and signing.</p><div className="actions"><button disabled={busy || !can("governor")} onClick={() => run(() => call("/v2/registry/discover"))}>Discover official MCP tools</button><button className="quiet" disabled={busy || !can("governor")} onClick={() => run(() => call("/v2/registry/network"))}>Read Testnet contracts</button></div></section><div className="agent-grid">{["credential", "verification", "compliance", "audit"].map(a => <section className="surface" key={a}><span className="agent-icon">⌘</span><h2>{a[0].toUpperCase() + a.slice(1)} Agent</h2><p>Registration unconfirmed</p><a href={`${api}/agents/${a}/.well-known/agent-card.json`} target="_blank" rel="noreferrer">Inspect agent card ↗</a><button className="quiet" disabled={busy || !can("governor") || !account} onClick={() => run(() => call(`/v2/registry/${a}/prepare`, "POST", { sender: account, agent_uri: `${api}/agents/${a}/registration.json` }))}>Prepare registration</button></section>)}</div><section className="surface"><h2>Monitor ownership, status & metadata</h2><div className="form-grid"><label>Agent<select value={agent} onChange={e => setAgent(e.target.value)}>{["credential", "verification", "compliance", "audit"].map(a => <option key={a}>{a}</option>)}</select></label><label>CIS-8004 token ID<input value={agentToken} onChange={e => setAgentToken(e.target.value)} /></label></div><button disabled={busy || !account || !agentToken || !can("governor")} onClick={() => run(() => call(`/v2/registry/${agent}/status`, "POST", { token_id: agentToken, owner_account: account }))}>Refresh chain observation</button><p className="small-note">Ownership matches refer to the current chain account. This check does not authenticate a wallet owner.</p></section></>}

        {tab === "Agent Playground" && <><AgentExplanation/><section className="surface"><h2>Send a structured A2A task</h2><p>The four agents use fixed operations. Free-text instructions cannot change policy, grant permissions or send money.</p><div className="form-grid"><label>Agent<select value={agent} onChange={e => setAgent(e.target.value)}>{["credential", "verification", "compliance", "audit"].map(a => <option key={a}>{a}</option>)}</select></label><label>Holder subject<input value={holder} onChange={e => setHolder(e.target.value)}/></label></div><button disabled={busy || !overview} onClick={() => run(() => call(`/a2a/${agent}`, "POST", { jsonrpc: "2.0", id: 1, method: "message/send", params: { message: { role: "user", messageId: crypto.randomUUID(), parts: [{ kind: "data", data: agent === "audit" ? {} : agent === "compliance" ? { request_id: requestId } : agent === "credential" ? { holder_subject: holder, credential: { synthetic: true, category } } : { holder_subject: holder, category } }] } } }))}>Run authenticated task</button><p>Compliance uses the request ID entered in Proof Requests. Inspect task status and artifacts in the response below.</p></section></>}

        {tab === "Agent Registry" && registrationPlan && <section className="surface"><h2>Review prepared registration</h2><p>Confirm the Testnet contract, public card URL and hash. The wallet will show the transaction and Testnet energy cost. No signature is requested until you select the button below.</p><pre>{JSON.stringify(registrationPlan, null, 2)}</pre><div className="actions"><button disabled={busy || !wallet || !can("governor")} onClick={() => run(async () => { if (!wallet) return; const hash = await registerAgent(wallet, account, registrationPlan); setTx(hash); setRegistrationPlan(null); return { transaction_hash: hash, state: "submitted", notice: "Check finality, then refresh registry state using the minted token ID." }; })}>Request wallet registration signature</button><button className="quiet" disabled={busy || !tx} onClick={() => run(async () => { const response = await fetch(`/api/chain/${tx}`); const data = await response.json(); if (!response.ok) throw new Error(data.error); return data; })}>Check transaction finality</button></div><label>Transaction hash<input value={tx} onChange={e => setTx(e.target.value)}/></label></section>}

        {tab === "Governance Centre" && <div className="content-grid"><section className="surface"><h2>Human authority</h2><p>HealthTrust reports technical credential checks. Hiring, professional eligibility and clinical decisions require an authorized person.</p><ul><li>Explicit wallet consent before presentation</li><li>Five-minute challenges and one-time consumption</li><li>Trusted issuer registry and exact predicate matching</li><li>No language model can override cryptographic checks</li></ul></section><section className="surface"><h2>Data & spending controls</h2><p>Synthetic records are encrypted off-chain. Only randomized audit commitments may be registered on Testnet.</p><p>Payments are disabled. No payment receipt or spending authority is issued.</p><p>Local role tokens expire after eight hours. Production identity configuration and an independent security review remain required.</p></section></div>}

        {tab === "Audit Explorer" && <section className="surface"><div className="surface-header"><h2>Privacy-preserving audit commitments</h2><div className="actions"><button disabled={busy || !can("auditor")} onClick={() => run(async () => { const data = await call("/v2/audit"); setAudits(data); return { count: data.length }; })}>Load events</button><button className="quiet" disabled={busy || !can("auditor")} onClick={() => run(() => call("/v2/audit/verify", "POST"))}>Verify local integrity</button></div></div><p>Salts, actor identifiers and record references stay encrypted off-chain. The wallet registers only the 32-byte randomized commitment.</p>{audits.map(event => <div className="record" key={event.id}><div><strong>{event.action}</strong><small>{event.commitment}</small><small>{event.anchor ? "Anchor evidence recorded · inspect response" : "No anchor evidence"}</small></div><div className="actions"><button disabled={busy || !wallet} onClick={() => run(async () => { if (!wallet) return; const hash = await anchorCommitment(wallet, account, event.commitment); setTx(hash); return { transaction_hash: hash, status: "submitted", notice: "Submission is not finality. Save the hash and check readback." }; })}>Request wallet anchor</button><button className="quiet" disabled={busy || !tx || !can("auditor")} onClick={() => run(() => call(`/v2/audit/${event.id}/anchor`, "POST", { transaction_hash: tx }))}>Verify anchor readback</button></div></div>)}<label>Transaction hash<input value={tx} onChange={e => setTx(e.target.value)}/></label></section>}

        {tab === "Payments" && <section className="surface"><div className="empty-state"><span>▱</span><h2>Payments are disabled</h2><p>Optional x402 Testnet payment execution has not been configured or evidenced. No funds can be spent through this workspace.</p></div><div className="readiness"><div><span>Automatic spending</span><strong>Disabled</strong></div><div><span>Payment receipts</span><strong>None issued</strong></div><div><span>Recipient authorization</span><strong>Required before enabling</strong></div><div><span>Human approval & limits</span><strong>Required before enabling</strong></div></div></section>}

        {busy && <div className="feedback" role="status">Checking the requested operation…</div>}
        {error && <div className="feedback error" role="alert">{error}</div>}
        {result !== null && <section className="surface response" aria-live="polite"><div className="surface-header"><h2>Operation response</h2><span className="subtle">INSPECT SOURCE & EVIDENCE</span></div><pre>{JSON.stringify(result, null, 2)}</pre></section>}
        <footer className="workspace-footer"><span>HealthTrust AI · Synthetic workforce credential research</span><span>Testnet by default · Human review required</span></footer>
      </main>
    </div>
  </div>;
}
