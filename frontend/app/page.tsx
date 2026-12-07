import Link from "next/link";

export default function Home() {
  return (
    <main>
      <header><span className="brand">HEALTHTRUST AI</span><span className="badge">SYNTHETIC DEMO</span></header>
      <section className="hero">
        <p className="eyebrow">CREDENTIAL VERIFICATION, EXPLAINED</p>
        <h1>Build trust in every credential.</h1>
        <p>A technical demonstration of signed synthetic credentials, explicit consent and verification.</p>
        <Link className="button" href="/dashboard">Open workspace <span aria-hidden>→</span></Link>
      </section>
      <section className="grid">
        <article><h2>Issue</h2><p>A fictional issuer signs a synthetic clinician credential.</p></article>
        <article><h2>Review</h2><p>The holder previews the entire disclosure and explicitly approves it.</p></article>
        <article><h2>Verify</h2><p>Check signatures, expiry, status, audience, nonce and replay.</p></article>
      </section>
      <aside><strong>Not for real patient or clinician data.</strong> This early local demonstration is not a healthcare decision system. It does not implement selective disclosure, zero-knowledge proofs, Concordium or independent user authentication.</aside>
    </main>
  );
}
