# Analytics and quick tutorial

## Optional read-only demo wallet connection

The default dashboard can connect a visitor's real Testnet account separately
from its synthetic model. It lazily detects the official provider on click and
uses `requestAccounts()`. It checks Testnet before and after approval and after
reading the selected account. Only checksum-valid wallet-approved addresses
can be selected. This read-only connector does not require the configured
operator account and grants no authentication or ownership proof.

Account/network/disconnect events invalidate the display. Cancellation, timeout
and unmount invalidate late replies and listeners are removed. Public addresses
stay in component memory; they are not sent to the app API or Anthropic. No
balance query, signing, proof or transaction call is made. Local clearing does
not revoke the extension's saved Connected sites permission. Live credential,
operator and evidence gates remain separate. See [wallet demo guide](live-wallet-demo.md).

Open the [HealthTrust dashboard](https://healthtrust-ai-nine.vercel.app/dashboard).
The Overview includes a chart preview and a quick-tutorial entry point. Analytics
and Tutorial also have dedicated navigation entries.

## Working synthetic workspace

The dashboard defaults to **Synthetic demo** in the Workspace mode selector.
Choose the guided operator profile to try every role's actions, then press
**Load workspace** for four fictional drafts. **Create draft** in Credential
Studio also works immediately; loading first is not required.

1. Select a category and create a draft. Add it to the demo wallet and inspect
   its status. No actual credential is issued and no finality is confirmed.
2. In Proof Requests, create or preview a demo request. Tick the explicit
   disclosure checkbox, then simulate a presentation using a matching wallet
   entry. Policy evaluation distinguishes the illustrated workflow from genuine
   verification; cryptographic checks remain not performed.
3. Registry examples show cards, illustrative MCP capabilities, preparation and
   simulated registration status. Agent Playground runs all four local task
   examples and a static explanation without contacting an LLM or A2A peer.
4. Audit Explorer loads synthetic event references and anchor examples. These
   references are not cryptographic commitments or confirmed transactions.
5. Payments demonstrates fictional credits: recipient restrictions, a two-credit
   request limit, a five-credit browser-session budget, explicit approval and
   idempotent simulated receipts. No CCD, token or money is transferred.

Results have a visible summary and a **View result** shortcut to labelled JSON.
Other demo profiles show role-denied examples. Reset restores the guided profile
and initial records. Mode switches and reloads discard browser demo state.
Real personal and clinical data cannot be entered into these fixed scenarios.

**Live Testnet** is a separate component with the original API authentication,
wallet signing, issuer, consent and evidence gates. It does not accept a demo
role as an authenticated identity. Live operations still require provisioning.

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
- **Demo workspace snapshot:** the synthetic records created by your local demo
  actions. It grants no authentication and cannot represent a real verified
  proof or finalized transaction. Its CSV source is `browser demo workspace`.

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
