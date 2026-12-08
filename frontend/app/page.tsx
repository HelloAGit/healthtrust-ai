import Link from "next/link";

export default function Home() {
  return (
    <main>
      <header><span className="brand">HEALTHTRUST AI</span><span className="badge">SYNTHETIC DEMO</span></header>
      <section className="hero">
        <p className="eyebrow">SYNTHETIC WORKFORCE CREDENTIAL RESEARCH</p>
        <h1>Build trust in every credential.</h1>
        <p>Explore synthetic credentials, wallet consent, deterministic agents and Concordium Testnet integration.</p>
        <Link className="button" href="/dashboard">Open workspace <span aria-hidden>→</span></Link>
      </section>
      <section className="grid">
        <article><h2>Issue</h2><p>Prepare fictional registration, qualification, training and insurance credentials.</p></article>
        <article><h2>Review</h2><p>The holder reviews exact proof statements and consents through their wallet.</p></article>
        <article><h2>Inspect evidence</h2><p>Require cryptographic verification, fresh status and request binding before reporting success.</p></article>
      </section>
      <aside><strong>Synthetic data only. Core acceptance is incomplete.</strong> Live Testnet issuance, wallet-generated ZK proofs, agent registration and anchoring still require provisioning and genuine evidence. Local signatures and protocol fixtures are not ZK proofs. Human workforce review is always required. <Link href="/demo">Try the browser-only credential journey — no API required.</Link></aside>
    </main>
  );
}
