"use client";
import { useEffect, useRef, useState } from "react";
import { connectTestnetSession, WalletConnectionError, watchWalletConnection } from "../../lib/wallet-session";
import "./wallet-connection.css";

type Session = Awaited<ReturnType<typeof connectTestnetSession>>;
type ConnectionState = { status: "idle" | "connecting" | "connected" | "error" | "changed"; session: Session | null; message: string };
const initial: ConnectionState = { status: "idle", session: null, message: "Optional live connection. Your demo records and actions stay simulated." };

export function useDemoWalletConnection() {
  const [state, setState] = useState<ConnectionState>(initial);
  const attempt = useRef(0);
  const mounted = useRef(true);
  const release = useRef<() => void>(() => {});
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; attempt.current++; release.current(); };
  }, []);
  function clear(message = "Local connection cleared. Revoke persistent site permissions in the wallet's Connected sites list if needed.") {
    attempt.current++; release.current(); release.current = () => {};
    setState({ status: "idle", session: null, message });
  }
  async function connect() {
    const current = ++attempt.current;
    release.current(); release.current = () => {};
    setState({ status: "connecting", session: null, message: "Open Concordium Wallet for Web and approve its Connect request. No transaction or signing request will be sent." });
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const { detectConcordiumProvider } = await import("@concordium/browser-wallet-api-helpers");
      const wallet = await detectConcordiumProvider(3000).catch(() => { throw new WalletConnectionError("missing"); });
      if (!mounted.current || attempt.current !== current) return;
      const session = await Promise.race([connectTestnetSession(wallet), new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new WalletConnectionError("timeout")), 45_000);
      })]);
      if (!mounted.current || attempt.current !== current) return;
      release.current = watchWalletConnection(wallet, () => {
        if (!mounted.current || attempt.current !== current) return;
        attempt.current++; release.current(); release.current = () => {};
        setState({ status: "changed", session: null, message: "Wallet account, network or connection changed. Reconnect to check Testnet and the account again." });
      });
      setState({ status: "connected", session, message: "Wallet reported this connected account on Testnet. No ownership challenge, credential verification or transaction was performed." });
    } catch (error) {
      if (!mounted.current || attempt.current !== current) return;
      setState({ status: "error", session: null, message: error instanceof WalletConnectionError ? error.message : "Wallet connection unavailable. Open the extension and retry; no transaction was requested." });
    } finally { if (timer) clearTimeout(timer); }
  }
  function chooseAccount(account: string) {
    setState(previous => previous.session?.accounts.includes(account) ? { ...previous, session: { ...previous.session, account } } : previous);
  }
  return { ...state, connect, clear, chooseAccount };
}

export function WalletConnectionPanel({ connection }: { connection: ReturnType<typeof useDemoWalletConnection> }) {
  const [copied, setCopied] = useState(false);
  const account = connection.session?.account;
  useEffect(() => { setCopied(false); }, [account]);
  const configured = process.env.NEXT_PUBLIC_CONCORDIUM_OPERATOR_ADDRESS || "";
  const connected = connection.status === "connected" && Boolean(account);
  return <section className="surface live-wallet-panel" aria-label="Real Testnet wallet connection"><div className="surface-header"><div><span className="chart-kicker blue">OPTIONAL LIVE CONNECTION · DEMO STAYS SYNTHETIC</span><h2>Connect your CCD Testnet account</h2></div><span className={`wallet-connection-tag ${connected ? "connected" : "pending"}`}>{connected ? "Connected · Testnet" : connection.status === "connecting" ? "Waiting for wallet" : "Not connected"}</span></div>
    <p role={connection.status === "error" ? "alert" : "status"}>{connection.message}</p>
    <ol className="wallet-preflight"><li><a href="https://docs.concordium.com/en/mainnet/docs/browser-wallet/setup-browser-wallet.html" target="_blank" rel="noreferrer">Install Wallet for Web</a> in your desktop browser.</li><li>Unlock it and select <strong>Testnet</strong>.</li><li>Click Connect and approve the wallet&apos;s connection request.</li></ol>
    <div className="actions"><button disabled={connection.status === "connecting"} onClick={connection.connect}>{connected ? "Reconnect CCD wallet" : "Connect CCD wallet"}</button>{connection.status === "connecting" ? <button className="quiet" onClick={() => connection.clear("Stopped waiting here. The wallet request may remain open; cancel it in the extension if needed.")}>Stop waiting</button> : connected && <button className="quiet" onClick={() => connection.clear()}>Clear local connection</button>}</div>
    <p className="small-note">This connection button requests public account access only. It never requests a transaction, signature or proof.</p>
    {account && <div className="live-account-details">{connection.session!.accounts.length > 1 && <label>Connected Testnet account<select aria-label="Connected Testnet account" value={account} onChange={event => connection.chooseAccount(event.target.value)}>{connection.session!.accounts.map(address => <option key={address}>{address}</option>)}</select></label>}<span>Public account address</span><code>{account}</code><button className="quiet" onClick={async () => { try { await navigator.clipboard.writeText(account); setCopied(true); } catch { setCopied(false); } }}>{copied ? "Address copied" : "Copy public address"}</button><p className="small-note">{configured && account === configured ? "Matches the configured operator address. " : "Visitor Testnet account. "}No operator role, API login or proof of ownership is granted by connecting.</p></div>}
    <details className="wallet-demo-guide"><summary>What to know about a live connection during a demo</summary><ol><li>Open this HTTPS site in desktop Chrome, Edge, Brave or another supported Chromium browser with <a href="https://docs.concordium.com/en/mainnet/docs/browser-wallet/setup-browser-wallet.html" target="_blank" rel="noreferrer">Concordium Wallet for Web</a> installed. An embedded browser or ordinary mobile browser may not expose the extension. This connector does not implement mobile WalletConnect.</li><li>Unlock the wallet, select <strong>Testnet</strong> and your account, then click Connect CCD wallet and approve <strong>Connect</strong> in the extension. Visitors can use their own Testnet accounts.</li><li>Connecting shares permitted public addresses with this page. The app keeps them in page memory and does not send them to its API or Anthropic. Never enter private keys, recovery words or wallet passwords into HealthTrust.</li><li>Connection itself sends no transaction and needs no transaction fee. Test CCD is needed only for later on-chain operations; obtain it through the official Testnet faucet when appropriate.</li><li>The demo's drafts, proofs, registrations, audit examples and fictional credits remain simulated even with a real wallet connected. Live issuance still needs backend, identity and issuer setup; signing would require a separate wallet review.</li><li>Account, network and disconnect changes clear this display. Clearing locally, reloading or switching workspace mode does not revoke the extension's saved site permission; manage that in its Connected sites list.</li></ol><a href="https://docs.concordium.com/en/mainnet/docs/browser-wallet/connect-app.html" target="_blank" rel="noreferrer">Official connection and disconnection guide ↗</a></details>
  </section>;
}
