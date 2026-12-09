import { openLiveMode } from "./live-mode";
import { test, expect } from "@playwright/test";

test("an unavailable live API offers a working browser demo", async ({ page }) => {
  await page.route("**/api/backend/health", route => route.abort());
  await page.goto("/dashboard");
  await openLiveMode(page);
  await expect(page.getByRole("status")).toContainText("API is not connected");
  await page.getByRole("link", { name: "Try the browser-only synthetic credential journey" }).click();
  await page.getByRole("button", { name: "Issue credential" }).click();
  await expect(page.locator("pre")).toContainText("synthetic-draft");
});

test("synthetic journey works without an API and requires consent and a fresh request", async ({ page }) => {
  const apiCalls: string[] = [];
  await page.route("**/api/backend/**", route => { apiCalls.push(route.request().url()); return route.abort(); });
  await page.goto("/demo");
  await expect(page.getByText("Browser simulation — no API required", { exact: true })).toBeVisible();
  for (const role of ["Issuer", "Holder", "Verifier"]) {
    await expect(page.getByLabel(`${role} token`, { exact: true })).toHaveValue("authorised");
  }
  await expect(page.getByRole("button", { name: "Verify", exact: true })).toBeDisabled();
  await page.getByRole("button", { name: "Issue credential", exact: true }).click();
  await expect(page.locator("pre")).toContainText('"status": "synthetic-draft"');
  await page.getByRole("button", { name: "View wallet" }).click();
  await expect(page.locator("pre")).toContainText("Cardiology");
  await page.getByRole("button", { name: "Create request" }).click();
  await expect(page.getByRole("button", { name: "Approve sharing" })).toBeDisabled();
  await page.getByRole("button", { name: "Preview claims" }).click();
  await expect(page.locator("pre")).toContainText('"consent": "required"');
  await expect(page.getByRole("button", { name: "Verify", exact: true })).toBeDisabled();
  await page.getByRole("button", { name: "Approve sharing" }).click();
  await page.getByRole("button", { name: "Verify", exact: true }).click();
  await expect(page.locator("pre")).toContainText('"result": "simulated-workflow-passed"');
  await expect(page.locator("pre")).toContainText('"cryptographic_verification": "not-performed"');
  await page.getByRole("button", { name: "Verify", exact: true }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("replay rejected");
  await page.getByRole("button", { name: "Reset journey" }).click();
  await expect(page.getByRole("button", { name: "Create request" })).toBeDisabled();
  await expect(page.getByRole("heading", { name: "Simulated result" })).toHaveCount(0);
  expect(apiCalls).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("role choices demonstrate access denial and reset stale consent", async ({ page }) => {
  await page.goto("/demo");
  await page.getByLabel("Issuer token", { exact: true }).selectOption("denied");
  await page.getByRole("button", { name: "Issue credential" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("authorised issuer");
  await page.getByLabel("Issuer token", { exact: true }).selectOption("authorised");
  await page.getByLabel("Holder token", { exact: true }).selectOption("denied");
  await page.getByRole("button", { name: "View wallet" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("authorised holder");
  await page.getByLabel("Holder token", { exact: true }).selectOption("authorised");
  await page.getByLabel("Verifier token", { exact: true }).selectOption("denied");
  await page.getByRole("button", { name: "Issue credential" }).click();
  await page.getByRole("button", { name: "Create request" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("authorised verifier");
  await page.getByLabel("Verifier token", { exact: true }).selectOption("");
  await expect(page.getByRole("button", { name: "Create request" })).toBeDisabled();
});

test("local API mode keeps custom tokens separate from simulated results", async ({ page }) => {
  await page.goto("/demo");
  await page.getByRole("button", { name: "Issue credential" }).click();
  await page.getByLabel("Journey mode").selectOption("api");
  await expect(page.getByLabel("Issuer token", { exact: true })).toHaveAttribute("type", "password");
  await expect(page.getByRole("heading", { name: "Simulated result" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Issue credential" })).toBeDisabled();
  await expect(page.getByText("Local signature demo — API required", { exact: true })).toBeVisible();
});
