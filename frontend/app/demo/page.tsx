"use client";

import Link from "next/link";
import { useState } from "react";

type Role = "issuer" | "holder" | "verifier";
type Json = Record<string, unknown> | unknown[];
const api = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export default function Demo() {
  const [tokens, setTokens] = useState<Record<Role, string>>({ issuer: "", holder: "", verifier: "" });
  const [credential, setCredential] = useState("");
  const [request, setRequest] = useState("");
  const [previewed, setPreviewed] = useState(false);
  const [approved, setApproved] = useState(false);
  const [result, setResult] = useState<Json | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function call(role: Role, path: string, method = "GET", data?: object): Promise<Json> {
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
      <p>Use locally configured demonstration tokens. They remain in this page&apos;s memory and are sent to the configured API. Never use real credentials or production secrets.</p>
      <section className="panel">
        <h2>Connect demonstration roles</h2>
        <div className="grid">
          {(["issuer", "holder", "verifier"] as Role[]).map(role => (
            <label key={role}>{role} token
              <input type="password" autoComplete="off" value={tokens[role]}
                onChange={event => setTokens({ ...tokens, [role]: event.target.value })} />
            </label>
          ))}
        </div>
      </section>
      <section className="panel">
        <h2>1. Issue a synthetic credential</h2>
        <p>Fictional clinician: active cardiologist with BLS training.</p>
        <button disabled={busy || !tokens.issuer} onClick={() => run(async () => {
          const value = await call("issuer", "/v1/credentials", "POST", {
            specialty: "Cardiology", registration_status: "active", training: "BLS",
          }) as Record<string, unknown>;
          setCredential(String(value.credential_id)); setRequest(""); setPreviewed(false); setApproved(false); setResult(value);
        })}>Issue credential</button>
      </section>
      <section className="panel">
        <h2>2. Open the wallet</h2>
        <button disabled={busy || !tokens.holder} onClick={() => run(async () => setResult(await call("holder", "/v1/wallet")))}>View wallet</button>
      </section>
      <section className="panel">
        <h2>3. Request and review disclosure</h2>
        <p>All claims will be shared. This demonstration does not support selective disclosure.</p>
        <div className="actions">
          <button disabled={busy || !credential || !tokens.verifier} onClick={() => run(async () => {
            const value = await call("verifier", "/v1/requests", "POST", { credential_id: credential }) as Record<string, unknown>;
            setRequest(String(value.request_id)); setPreviewed(false); setApproved(false); setResult(value);
          })}>Create request</button>
          <button disabled={busy || !request || !tokens.holder} onClick={() => run(async () => {
            setResult(await call("holder", `/v1/requests/${request}/preview`)); setPreviewed(true);
          })}>Preview claims</button>
          <button disabled={busy || !previewed || approved} onClick={() => run(async () => {
            setResult(await call("holder", `/v1/requests/${request}/approve`, "POST")); setApproved(true);
          })}>Approve sharing</button>
        </div>
      </section>
      <section className="panel">
        <h2>4. Verify the presentation</h2>
        <button disabled={busy || !approved || !tokens.verifier} onClick={() => run(async () => {
          setResult(await call("verifier", `/v1/requests/${request}/verify`, "POST"));
        })}>Verify</button>
        <p>Verification is not a compliance or employment decision.</p>
      </section>
      {busy && <p role="status">Working…</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {result && <section className="panel" aria-live="polite"><h2>Backend response</h2><pre>{JSON.stringify(result, null, 2)}</pre></section>}
    </main>
  );
}
