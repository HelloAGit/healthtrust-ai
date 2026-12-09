# Connect a Testnet wallet during a demo

1. Open [HealthTrust](https://healthtrust-ai-nine.vercel.app/dashboard) in a
   supported desktop browser with Concordium Wallet for Web installed.
2. Unlock the extension, select **Testnet** and your account. Testnet and Mainnet
   accounts differ; an Ethereum address cannot be used here.
3. Click **Connect CCD wallet**, then approve **Connect** in the extension.
   If permission is already saved, the wallet may reuse it without a new popup.
4. Check the displayed public account. Choose among approved accounts if offered.
   The connection is wallet-reported and does not prove professional identity
   or cryptographic ownership. No balance or funding claim is displayed.

Connection requests public account access only, sends no transaction and needs
no fee. Never enter private keys, recovery words or wallet passwords into the
app or an AI conversation. Public addresses stay in page memory, not the app API
or Anthropic. Later transactions need separate wallet review and Test CCD.

**Synthetic demo remains synthetic after connecting.** Drafts, illustrated
proofs, registry examples, audits and fictional credits do not become live
operations. Live issuance still needs backend, identity and issuer provisioning.
A wallet connection does not provide API authorization or professional eligibility.

Account/network/disconnect changes clear the display. Stop waiting ignores late
replies but does not close an extension popup. Clearing locally, switching modes
or reloading does not revoke saved permission: use the wallet's Connected sites
list. Mobile WalletConnect is not implemented. If an embedded or mobile browser
cannot expose the extension, open the HTTPS address in your desktop browser.
Offline presenters may use **Simulate wallet connection** in the role toolbar,
which is explicitly an illustration.

Official references: [wallet setup and network selection](https://docs.concordium.com/en/mainnet/docs/browser-wallet/setup-browser-wallet.html),
[connection and disconnection](https://docs.concordium.com/en/mainnet/docs/browser-wallet/connect-app.html).
