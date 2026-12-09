import type { Page } from "@playwright/test";
import { AccountAddress } from "@concordium/web-sdk";
import { TESTNET_GENESIS_HASH } from "../lib/network";
export const walletAccount = AccountAddress.toBase58(AccountAddress.fromBuffer(new Uint8Array(32).fill(7).buffer));
export const visitorAccount = AccountAddress.toBase58(AccountAddress.fromBuffer(new Uint8Array(32).fill(8).buffer));
export async function installWallet(page: Page, scenario = "testnet") {
  await page.addInitScript(({ accounts, chain, scenario }) => {
    const listeners = new Map<string, Set<() => void>>();
    const stats = { accountRequests: 0, signingCalls: 0, proofCalls: 0, copied: "" };
    let finish: ((accounts: string[]) => void) | undefined;
    const state = { chain: scenario === "mainnet" ? "mainnet-genesis" : scenario === "locked" ? undefined : chain };
    const wallet = {
      async getSelectedChain() { return state.chain; },
      async requestAccounts() { stats.accountRequests++; if (scenario === "declined") throw new Error("DO_NOT_EXPOSE_PROVIDER_ERROR"); if (scenario === "pending") return new Promise<string[]>(resolve => { finish = resolve; }); return scenario === "multiple" ? accounts : [accounts[0]]; },
      async getMostRecentlySelectedAccount() { return accounts[0]; },
      on(event: string, callback: () => void) { if (!listeners.has(event)) listeners.set(event, new Set()); listeners.get(event)!.add(callback); return wallet; },
      removeListener(event: string, callback: () => void) { listeners.get(event)?.delete(callback); return wallet; },
      async sendTransaction() { stats.signingCalls++; throw new Error("Signing must not occur in read-only connection"); },
      async requestVerifiablePresentation() { stats.proofCalls++; throw new Error("Proof must not occur in read-only connection"); },
    };
    Object.defineProperty(window, "concordium", { value: wallet, configurable: true });
    Object.defineProperty(window, "__walletFixture", { value: { stats, emit(event: string) { for (const listener of [...listeners.get(event) ?? []]) listener(); }, finish() { finish?.([accounts[0]]); }, listenerCount() { return [...listeners.values()].reduce((sum, set) => sum + set.size, 0); } } });
    Object.defineProperty(navigator, "clipboard", { value: { async writeText(value: string) { stats.copied = value; } }, configurable: true });
  }, { accounts: [walletAccount, visitorAccount], chain: TESTNET_GENESIS_HASH, scenario });
}
export async function walletStats(page: Page) {
  return page.evaluate(() => (window as unknown as { __walletFixture: { stats: { accountRequests: number; signingCalls: number; proofCalls: number; copied: string } } }).__walletFixture.stats);
}
export async function emitWalletEvent(page: Page, event: string) {
  await page.evaluate(event => (window as unknown as { __walletFixture: { emit: (name: string) => void } }).__walletFixture.emit(event), event);
}
