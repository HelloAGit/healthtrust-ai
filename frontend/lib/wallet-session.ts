import type { WalletApi } from "@concordium/browser-wallet-api-helpers";
import { TESTNET_GENESIS_HASH } from "./network";

export type ReadOnlyWallet = Pick<WalletApi, "requestAccounts" | "getMostRecentlySelectedAccount" | "getSelectedChain" | "on" | "removeListener">;
export type ConnectionErrorCode = "missing" | "locked" | "network" | "declined" | "account" | "unavailable" | "timeout";
const messages: Record<ConnectionErrorCode, string> = {
  missing: "Concordium Wallet for Web was not found. Open this site in the desktop browser where the extension is installed, then retry.",
  locked: "Unlock or finish setting up your Concordium wallet, select Testnet and an account, then retry.",
  network: "Select Concordium Testnet in your wallet, then reconnect. Mainnet is not accepted here.",
  declined: "Connection was not approved or no account was shared. Open the wallet, select your Testnet account and retry.",
  account: "The wallet did not return a valid Concordium account address. Select your account in the wallet and retry.",
  unavailable: "The wallet connection was interrupted. Open the extension and retry; no transaction was requested.",
  timeout: "Still waiting for the wallet. Open its connection request, or cancel it there and retry here.",
};
export class WalletConnectionError extends Error {
  constructor(public code: ConnectionErrorCode) { super(messages[code]); this.name = "WalletConnectionError"; }
}
async function requireTestnet(wallet: ReadOnlyWallet) {
  const chain = await wallet.getSelectedChain();
  if (!chain) throw new WalletConnectionError("locked");
  if (chain !== TESTNET_GENESIS_HASH) throw new WalletConnectionError("network");
}

/** Read-only permission request. No signing, proofs, transfer, API or balance calls. */
export async function connectTestnetSession(wallet: ReadOnlyWallet) {
  try {
    await requireTestnet(wallet);
    const shared = await wallet.requestAccounts().catch(() => { throw new WalletConnectionError("declined"); });
    await requireTestnet(wallet);
    if (!Array.isArray(shared) || !shared.length) throw new WalletConnectionError("declined");
    if (shared.length > 50) throw new WalletConnectionError("account");
    const { AccountAddress } = await import("@concordium/web-sdk");
    const accounts = [...new Set(shared)];
    try { for (const address of accounts) if (typeof address !== "string" || AccountAddress.toBase58(AccountAddress.fromBase58(address)) !== address) throw new Error("Invalid account"); }
    catch { throw new WalletConnectionError("account"); }
    const selected = await wallet.getMostRecentlySelectedAccount();
    await requireTestnet(wallet);
    return { account: selected && accounts.includes(selected) ? selected : accounts[0], accounts, network: "testnet" as const };
  } catch (error) {
    if (error instanceof WalletConnectionError) throw error;
    throw new WalletConnectionError("unavailable");
  }
}

export function watchWalletConnection(wallet: ReadOnlyWallet, changed: () => void) {
  wallet.on("accountChanged", changed); wallet.on("chainChanged", changed); wallet.on("accountDisconnected", changed);
  const remove = [() => wallet.removeListener("accountChanged", changed), () => wallet.removeListener("chainChanged", changed), () => wallet.removeListener("accountDisconnected", changed)];
  return () => { for (const listener of remove) { try { listener(); } catch { /* Stale extension: local session still clears. */ } } };
}
