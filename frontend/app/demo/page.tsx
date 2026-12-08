"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { JourneyDemo, type DemoChoice } from "../../lib/journey-demo";

type Role = "issuer" | "holder" | "verifier";
type Json = Record<string, unknown> | unknown[];
const api = process.env.NEXT_PUBLIC_API_URL || "/api/backend";

export default function Demo() {
  const [mode, setMode] = useState<"simulation" | "api">("simulation");
  const [choices, setChoices] = useState<Record<Role, DemoChoice>>({ issuer: "authorised", holder: "authorised", verifier: "authorised" });
  const simulation = useRef<JourneyDemo | null>(null);
  const [tokens, setTokens] = useState<Record<Role, string>>({ issuer: "", holder: "", verifier: "" });
  const [credential, setCredential] = useState("");
  const [request, setRequest] = useState("");
  const [previewed, setPreviewed] = useState(false);
  const [approved, setApproved] = useState(false);
  const [result, setResult] = useState<Json | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function resetJourney() {
    simulation.current = null;
    setCredential(""); setRequest(""); setPreviewed(false); setApproved(false); setResult(null); setError("");
  }
  const ready = (role: Role) => mode === "simulation" ? Boolean(choices[role]) : Boolean(tokens[role]);

  async function call(role: Role, path: string, method = "GET", data?: object): Promise<Json> {
    if (mode === "simulation") {
      simulation.current ??= new JourneyDemo();
      return simulation.current.call(role, choices[role], path, method, data);
    }
    const response = await fetch(`${api}${path}`, {
      method,
      headers: { Authorization: `Bearer ${tokens[role]}`, "Content-Type": "application/json" },
      body: data ? JSON.stringify(data) : undefined,
    });
    const body: unknown = await response.json();
    if (!response.ok) {
      const detail = typeof body === "object" && body !== null && "detail" in body ? body.detail : "Request failed";
      throw new Error(typeof detail === "string" ? detail : "Request failed");
    }
    return body as Json;
  }

  async function run(action: () => Promise<void>) {
    setBusy(true); setError(""); setResult(null);
    try { await action(); } catch (e) { setError(e instanceof Error ? e.message : "Request failed"); }
    finally { setBusy(false); }
  }

  return (
    <main>
      <header><Link className="brand" href="/">HEALTHTRUST AI</Link><span className="badge">SYNTHETIC DEMO</span></header>
      <h1>Follow the credential journey</h1>
      <p>Explore a fictional clinician&apos;s credential journey. Browser simulation works without an API, wallet or secret tokens. No real credentials or personal data are needed.</p>
      <aside><strong>{mode === "simulation" ? "Browser simulation — no API required" : "Local signature demo — API required"}</strong><br/>
        {mode === "simulation" ? "All results are simulated and disappear when you reset or reload. No digital signature, zero-knowledge proof or blockchain transaction is generated or verified." : "Use only locally configured demonstration tokens. This legacy demo uses signatures and full disclosure, not zero-knowledge proofs. Its API is not enabled on the hosted platform."}
      </aside>
      <section className="panel">
        <h2>Connect demonstration roles</h2>
        <label>Journey mode<select aria-label="Journey mode" disabled={busy} value={mode} onChange={event => {
          setMode(event.target.value as "simulation" | "api"); setTokens({ issuer: "", holder: "", verifier: "" }); resetJourney();
        }}><option value="simulation">Browser simulation (no tokens needed)</option><option value="api">Local API (custom demo tokens)</option></select></label>
        <p>Choose an authorised role to follow the journey, or an access-denied option to demonstrate a rejected operation. Demo choices grant no API access.</p>
        <div className="grid">
          {(["issuer", "holder", "verifier"] as Role[]).map(role => (
            <label key={role}>{role[0].toUpperCase() + role.slice(1)} token
              {mode === "simulation" ? <select aria-label={`${role[0].toUpperCase() + role.slice(1)} token`} disabled={busy} value={choices[role]} onChange={event => {
                setChoices({ ...choices, [role]: event.target.value as DemoChoice }); resetJourney();
              }}>
                <option value="">Choose a demo role</option>
                <option value="authorised">Authorised synthetic {role}</option>
                <option value="denied">Access denied — {role} example</option>
              </select> : <input aria-label={`${role[0].toUpperCase() + role.slice(1)} token`} type="password" autoComplete="off" value={tokens[role]} disabled={busy}
                onChange={event => { setTokens({ ...tokens, [role]: event.target.value }); resetJourney(); }} />}
            </label>
          ))}
        </div>
        <p><button disabled={busy} onClick={resetJourney}>Reset journey</button></p>
      </section>
      <section className="panel">
        <h2>1. Issue a synthetic credential</h2>
        <p>Fictional clinician: active cardiologist with BLS training.</p>
        <button disabled={busy || !ready("issuer")} onClick={() => run(async () => {
          const value = await call("issuer", "/v1/credentials", "POST", {
            specialty: "Cardiology", registration_status: "active", training: "BLS",
          }) as Record<string, unknown>;
          setCredential(String(value.credential_id)); setRequest(""); setPreviewed(false); setApproved(false); setResult(value);
        })}>Issue credential</button>
      </section>
      <section className="panel">
        <h2>2. Open the wallet</h2>
        <button disabled={busy || !ready("holder")} onClick={() => run(async () => setResult(await call("holder", "/v1/wallet")))}>View wallet</button>
      </section>
      <section className="panel">
        <h2>3. Request and review disclosure</h2>
        <p>All claims will be shared. This demonstration does not support selective disclosure.</p>
        <div className="actions">
          <button disabled={busy || !credential || !ready("verifier")} onClick={() => run(async () => {
            const value = await call("verifier", "/v1/requests", "POST", { credential_id: credential }) as Record<string, unknown>;
            setRequest(String(value.request_id)); setPreviewed(false); setApproved(false); setResult(value);
          })}>Create request</button>
          <button disabled={busy || !request || !ready("holder")} onClick={() => run(async () => {
            setResult(await call("holder", `/v1/requests/${request}/preview`)); setPreviewed(true);
          })}>Preview claims</button>
          <button disabled={busy || !previewed || approved || !ready("holder")} onClick={() => run(async () => {
            setResult(await call("holder", `/v1/requests/${request}/approve`, "POST")); setApproved(true);
          })}>Approve sharing</button>
        </div>
      </section>
      <section className="panel">
        <h2>4. Verify the presentation</h2>
        <button disabled={busy || !approved || !ready("verifier")} onClick={() => run(async () => {
          setResult(await call("verifier", `/v1/requests/${request}/verify`, "POST"));
        })}>Verify</button>
        <p>Verification is not a compliance or employment decision.</p>
      </section>
      {busy && <p role="status">Working…</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {result && <section className="panel" aria-live="polite"><h2>{mode === "simulation" ? "Simulated result" : "Backend response"}</h2><pre>{JSON.stringify(result, null, 2)}</pre></section>}
    </main>
  );
}
