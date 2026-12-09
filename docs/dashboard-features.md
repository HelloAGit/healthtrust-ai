# Analytics and quick tutorial

Open the [HealthTrust dashboard](https://healthtrust-ai-nine.vercel.app/dashboard).
The Overview includes a chart preview and a quick-tutorial entry point. Analytics
and Tutorial also have dedicated navigation entries.

## Analytics

Three colourful charts show credential categories, request states and issuance
stages. Source labels are always visible:

- **Synthetic illustration:** fixed fictional counts for learning. No successful
  proof or finalized credential is included in this sample. These counts are not
  platform activity or chain confirmations.
- **Authenticated snapshot:** only the credentials and requests returned to the
  loaded API session. This option is unavailable without an authenticated
  workspace. Records are not a network-wide view, and historical checks do not
  establish current eligibility. Reload the workspace to refresh the snapshot.

Filter by category, order bars by count, inspect the accessible data table or
export aggregate CSV. Exports contain only fixed chart labels, counts and their
source classification. They contain no credential/holder/request identifiers,
attributes, wallet addresses or tokens. Unknown categories/states are grouped
under fixed Other labels; caller-supplied values never become CSV cells.

Clearing the API token removes session data. A selected session source remains
empty, with an explicit notice; it never silently switches to illustrative data.
Filters stay in component memory and reset when that view is reopened.

## Hypothetical policy lab

Select a missing-proof, no-consent, stale-status or all-assumptions scenario.
Change the four educational assumptions and evaluate. The result either lists
missing assumptions or explains that the hypothetical scenario would proceed
to human review. Every result explicitly says no credential was verified.

The lab never reads proof bodies, signs, calls agents, issues credentials,
changes consent or sends a verification request. It is not the backend's
cryptographic verifier or policy engine.

## Observed setup checklist

The four signals are API configuration reported by health, authenticated
workspace loaded, Testnet wallet connected and issuer identifier configured.
These are observed configuration signals, not a compliance score, approval,
proof-verification badge or evidence of live Testnet acceptance.

## Brief tutorial

Four steps cover the browser-only synthetic journey, advisory AI explanations,
Testnet wallet connection and the prerequisites for a live credential journey.
Each step links to the relevant feature. Steps opened are tracked only during
the tutorial visit; opening a step does not certify training or complete an
operational milestone. Short FAQs explain readiness, chart provenance and AI.

The existing credential, wallet, agent, audit and payment gates are preserved.
Hosted credential provisioning remains incomplete; the new views do not bypass it.
