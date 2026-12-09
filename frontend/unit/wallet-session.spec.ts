import { test, expect } from "@playwright/test";
import { AccountAddress } from "@concordium/web-sdk";
import { connectTestnetSession, watchWalletConnection, type ReadOnlyWallet } from "../lib/wallet-session";
import { TESTNET_GENESIS_HASH } from "../lib/network";

const address = (byte: number) => AccountAddress.toBase58(AccountAddress.fromBuffer(new Uint8Array(32).fill(byte).buffer));
const first = address(7), second = address(8);
function fixture(options: { chains?: (string | undefined)[]; accounts?: string[]; selected?: string; reject?: boolean } = {}) {
  let chainReads = 0, requests = 0;
  const listeners = new Map<string, Set<() => void>>();
  const wallet = {
    async getSelectedChain() { return options.chains ? options.chains[Math.min(chainReads++, options.chains.length - 1)] : TESTNET_GENESIS_HASH; },
    async requestAccounts() { requests++; if (options.reject) throw new Error("PRIVATE_PROVIDER_ERROR"); return options.accounts ?? [first]; },
    async getMostRecentlySelectedAccount() { return options.selected ?? first; },
    on(name: string, callback: () => void) { if (!listeners.has(name)) listeners.set(name, new Set()); listeners.get(name)!.add(callback); return wallet; },
    removeListener(name: string, callback: () => void) { listeners.get(name)?.delete(callback); return wallet; },
  };
  return { wallet: wallet as unknown as ReadOnlyWallet, requests: () => requests, emit: (name: string) => listeners.get(name)?.forEach(listener => listener()), listeners };
}
test("an approved Testnet account connects using public permission methods only", async () => {
  const f = fixture();
  expect(await connectTestnetSession(f.wallet)).toEqual({ account: first, accounts: [first], network: "testnet" });
  expect(f.requests()).toBe(1);
});
test("mainnet and a locked wallet are rejected before requesting account permission", async () => {
  for (const chain of ["mainnet-genesis", undefined]) {
    const f = fixture({ chains: [chain] });
    await expect(connectTestnetSession(f.wallet)).rejects.toMatchObject({ code: chain ? "network" : "locked" });
    expect(f.requests()).toBe(0);
  }
});
test("a network change during the permission prompt prevents a connected result", async () => {
  const f = fixture({ chains: [TESTNET_GENESIS_HASH, "changed-network"] });
  await expect(connectTestnetSession(f.wallet)).rejects.toMatchObject({ code: "network" });
  expect(f.requests()).toBe(1);
});
test("a network change after account selection also prevents a connected result", async () => {
  const f = fixture({ chains: [TESTNET_GENESIS_HASH, TESTNET_GENESIS_HASH, "changed-network"] });
  await expect(connectTestnetSession(f.wallet)).rejects.toMatchObject({ code: "network" });
});
test("declined and empty grants do not leak provider errors or become connections", async () => {
  for (const options of [{ reject: true }, { accounts: [] }]) {
    const f = fixture(options);
    await expect(connectTestnetSession(f.wallet)).rejects.toMatchObject({ code: "declined" });
    await expect(connectTestnetSession(f.wallet)).rejects.not.toThrow("PRIVATE_PROVIDER_ERROR");
  }
});
test("invalid account encodings are rejected", async () => {
  const f = fixture({ accounts: ["0x-not-a-concordium-account"] });
  await expect(connectTestnetSession(f.wallet)).rejects.toMatchObject({ code: "account" });
});
test("only approved accounts are selectable, with duplicates removed", async () => {
  const f = fixture({ accounts: [first, second, first], selected: second });
  expect(await connectTestnetSession(f.wallet)).toEqual({ account: second, accounts: [first, second], network: "testnet" });
  const unapproved = fixture({ accounts: [first], selected: second });
  expect((await connectTestnetSession(unapproved.wallet)).account).toBe(first);
});
test("connection observers clean up only their own listeners", () => {
  const f = fixture(); let changes = 0, unrelatedChanges = 0;
  f.wallet.on("accountChanged", () => { unrelatedChanges++; });
  const cleanup = watchWalletConnection(f.wallet, () => { changes++; });
  for (const event of ["accountChanged", "chainChanged", "accountDisconnected"]) f.emit(event);
  expect(changes).toBe(3);
  cleanup(); f.emit("accountChanged");
  expect(changes).toBe(3); expect(unrelatedChanges).toBe(2);
});
