import { test, expect } from "@playwright/test";
import { emitWalletEvent, installWallet, visitorAccount, walletAccount, walletStats } from "./wallet-fixture";
const panel = (page: import("@playwright/test").Page) => page.getByRole("region", { name: "Real Testnet wallet connection" });

test("a wallet-approved Testnet connection works inside the demo without API, proof or signing calls", async ({ page }) => {
  await installWallet(page);
  const calls: string[] = [];
  await page.route("**/api/**", route => { calls.push(route.request().url()); return route.abort(); });
  await page.goto("/dashboard");
  await panel(page).getByRole("button", { name: "Connect CCD wallet", exact: true }).click();
  await expect(panel(page).getByText("Connected · Testnet", { exact: true })).toBeVisible();
  await expect(panel(page).getByText(walletAccount, { exact: true })).toBeVisible();
  await expect(page.getByLabel("Workspace mode", { exact: true })).toHaveValue("demo");
  await page.getByRole("navigation", { name: "Workspace navigation" }).getByRole("button", { name: "Credential Studio", exact: true }).click();
  await page.getByRole("button", { name: "Create draft", exact: true }).click();
  await expect(page.locator(".response pre")).toContainText('"mode": "browser-demo"');
  expect(await walletStats(page)).toMatchObject({ accountRequests: 1, signingCalls: 0, proofCalls: 0 });
  expect(calls).toEqual([]);
  await panel(page).getByRole("button", { name: "Clear local connection" }).click();
  await expect(panel(page)).toContainText("Revoke persistent site permissions");
  await expect(panel(page).getByText(walletAccount, { exact: true })).toHaveCount(0);
});

test("missing extension shows actionable desktop guidance without a false connected status", async ({ page }) => {
  await page.goto("/dashboard");
  await panel(page).getByRole("button", { name: "Connect CCD wallet", exact: true }).click();
  await expect(panel(page).getByRole("alert")).toContainText("was not found", { timeout: 10000 });
  await expect(panel(page).getByText("Connected · Testnet", { exact: true })).toHaveCount(0);
  await panel(page).getByText("What to know about a live connection during a demo", { exact: true }).click();
  await expect(panel(page)).toContainText("does not implement mobile WalletConnect");
  await expect(panel(page)).toContainText("Connection itself sends no transaction");
});

for (const scenario of ["mainnet", "locked", "declined"]) {
  test(`wallet ${scenario} condition has a recovery message and no success claim`, async ({ page }) => {
    await installWallet(page, scenario);
    await page.goto("/dashboard");
    await panel(page).getByRole("button", { name: "Connect CCD wallet", exact: true }).click();
    await expect(panel(page).getByRole("alert")).toContainText(scenario === "mainnet" ? "Select Concordium Testnet" : scenario === "locked" ? "Unlock" : "not approved");
    await expect(panel(page).getByText("Connected · Testnet", { exact: true })).toHaveCount(0);
    expect(await walletStats(page)).toMatchObject({ accountRequests: scenario === "declined" ? 1 : 0, signingCalls: 0, proofCalls: 0 });
  });
}

test("wallet lifecycle changes invalidate the display and mode switching removes listeners", async ({ page }) => {
  await installWallet(page); await page.goto("/dashboard");
  for (const event of ["accountChanged", "chainChanged", "accountDisconnected"]) {
    await panel(page).getByRole("button", { name: "Connect CCD wallet", exact: true }).click();
    await expect(panel(page).getByText("Connected · Testnet", { exact: true })).toBeVisible();
    await emitWalletEvent(page, event);
    await expect(panel(page)).toContainText("Reconnect to check Testnet");
    await expect(panel(page).getByText(walletAccount, { exact: true })).toHaveCount(0);
  }
  await panel(page).getByRole("button", { name: "Connect CCD wallet", exact: true }).click();
  await expect(panel(page).getByText("Connected · Testnet", { exact: true })).toBeVisible();
  await page.getByLabel("Workspace mode", { exact: true }).selectOption("live");
  expect(await page.evaluate(() => (window as unknown as { __walletFixture: { listenerCount: () => number } }).__walletFixture.listenerCount())).toBe(0);
  await page.getByLabel("Workspace mode", { exact: true }).selectOption("demo");
  await expect(panel(page).getByText("Connected · Testnet", { exact: true })).toHaveCount(0);
});

test("only wallet-approved accounts can be selected and their public address can be copied", async ({ page }) => {
  await installWallet(page, "multiple"); await page.goto("/dashboard");
  await panel(page).getByRole("button", { name: "Connect CCD wallet", exact: true }).click();
  await expect(panel(page).getByLabel("Connected Testnet account")).toBeVisible();
  await panel(page).getByLabel("Connected Testnet account").selectOption(visitorAccount);
  await panel(page).getByRole("button", { name: "Copy public address" }).click();
  await expect(panel(page).getByRole("button", { name: "Address copied" })).toBeVisible();
  expect((await walletStats(page)).copied).toBe(visitorAccount);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("stopping a pending request ignores a late wallet reply", async ({ page }) => {
  await installWallet(page, "pending"); await page.goto("/dashboard");
  await panel(page).getByRole("button", { name: "Connect CCD wallet", exact: true }).click();
  await expect(panel(page).getByRole("button", { name: "Stop waiting" })).toBeVisible();
  await panel(page).getByRole("button", { name: "Stop waiting" }).click();
  await page.evaluate(() => (window as unknown as { __walletFixture: { finish: () => void } }).__walletFixture.finish());
  await expect(panel(page).getByText("Connected · Testnet", { exact: true })).toHaveCount(0);
  await expect(panel(page)).toContainText("Stopped waiting here");
});
