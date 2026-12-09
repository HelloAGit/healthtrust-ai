import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
const go = async (page: import("@playwright/test").Page, tab: string) => page.getByRole("navigation", { name: "Workspace navigation" }).getByRole("button", { name: tab, exact: true }).click();
const output = (page: import("@playwright/test").Page) => page.locator(".response pre");

test("Load workspace, Create draft, wallet and consented presentation work with all APIs blocked", async ({ page }, testInfo) => {
  const calls: string[] = [];
  await page.route("**/api/**", route => { calls.push(route.request().url()); return route.abort(); });
  await page.goto("/dashboard");
  await expect(page.getByLabel("Workspace mode", { exact: true })).toHaveValue("demo");
  await expect(page.getByRole("button", { name: "Load workspace", exact: true })).toBeEnabled();
  await page.getByRole("button", { name: "Load workspace", exact: true }).click();
  await expect(page.getByText("4 synthetic credentials · 0 demo requests", { exact: true })).toBeVisible();
  await go(page, "Credential Studio");
  await page.getByLabel("Credential category").selectOption("mandatory-training");
  await page.getByRole("button", { name: "Create draft", exact: true }).click();
  const id = (JSON.parse((await output(page).textContent())!) as { credential: { id: string } }).credential.id;
  const row = page.locator(".record").filter({ hasText: id });
  await row.getByRole("button", { name: "Add to demo wallet" }).click();
  await expect(output(page)).toContainText('"state": "demo-wallet-added"');
  await row.getByRole("button", { name: "Check demo status" }).click();
  await expect(output(page)).toContainText('"finalized": false');
  await page.screenshot({ path: `../work/demo-studio-${testInfo.project.name}.png`, fullPage: true });
  await go(page, "Proof Requests");
  await page.getByRole("button", { name: "Create five-minute request" }).click();
  await page.getByRole("button", { name: "Preview requested disclosure" }).click();
  await expect(page.getByRole("button", { name: "Simulate wallet presentation" })).toBeDisabled();
  await page.getByLabel("I approve this simulated disclosure only").check();
  await page.getByRole("button", { name: "Simulate wallet presentation" }).click();
  await expect(output(page)).toContainText('"credential_verified": false');
  await expect(output(page)).toContainText('"state": "demo-reviewed"');
  await page.getByRole("button", { name: "Evaluate technical policy" }).click();
  await expect(output(page)).toContainText('"simulated_workflow_ready": true');
  await expect(output(page)).toContainText('"technical_checks_satisfied": false');
  expect(calls).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("registry, all agents, governance and audit buttons produce explicit local results", async ({ page }) => {
  const calls: string[] = [];
  await page.route("**/api/**", route => { calls.push(route.request().url()); return route.abort(); });
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Simulate wallet connection" }).click();
  await expect(output(page)).toContainText('"ownership": "not-verified"');
  await go(page, "Agent Registry");
  await page.getByRole("button", { name: "Explore demo MCP tools" }).click();
  await expect(output(page)).toContainText('"remote_endpoint_contacted": false');
  await page.getByRole("button", { name: "View demo contract setup" }).click();
  await expect(output(page)).toContainText('"registry_contract": null');
  const card = page.locator(".agent-grid .surface").filter({ has: page.getByRole("heading", { name: "Verification Agent", exact: true }) });
  await card.getByRole("button", { name: "Inspect demo agent card" }).click();
  await expect(output(page)).toContainText('"active_on_chain": false');
  await card.getByRole("button", { name: "Prepare registration" }).click();
  await page.getByRole("button", { name: "Simulate registration", exact: true }).click();
  await page.getByRole("button", { name: "Inspect demo registration status" }).click();
  await expect(output(page)).toContainText('"registered_on_chain": false');
  await go(page, "Agent Playground");
  for (const agent of ["credential", "verification", "compliance", "audit"]) {
    await page.getByLabel("Demo agent", { exact: true }).selectOption(agent);
    await page.getByRole("button", { name: "Run demo task" }).click();
    await expect(output(page)).toContainText('"state": "completed-demo"');
  }
  await page.getByRole("button", { name: "Generate demo explanation" }).click();
  await expect(output(page)).toContainText('"model_called": false');
  await go(page, "Governance Centre");
  await page.getByRole("button", { name: "Run governance demo checks" }).click();
  await expect(output(page)).toContainText('"autonomous_eligibility_decisions": false');
  await go(page, "Audit Explorer");
  await page.getByRole("button", { name: "Load events" }).click();
  await page.getByRole("button", { name: "Inspect demo audit trail" }).click();
  const event = page.locator(".record").filter({ hasText: "demo.workspace.created" });
  await event.getByRole("button", { name: "Simulate anchor request" }).click();
  await event.getByRole("button", { name: "Inspect demo anchor", exact: true }).click();
  await expect(output(page)).toContainText('"chain_evidence": null');
  expect(calls).toEqual([]);
});

test("demo payment controls show approval, idempotency and rejected limits without sending funds", async ({ page }) => {
  await page.goto("/dashboard"); await go(page, "Payments");
  await page.getByRole("button", { name: "Preview demo quote" }).click();
  await expect(output(page)).toContainText('"payment_sent": false');
  await expect(page.getByRole("button", { name: "Create simulated receipt" })).toBeDisabled();
  await page.getByLabel("I approve this simulated charge only").check();
  await page.getByRole("button", { name: "Create simulated receipt" }).click();
  await expect(output(page)).toContainText('"spent_credits": 1');
  await page.getByRole("button", { name: "Create simulated receipt" }).click();
  await expect(output(page)).toContainText('"idempotent_replay": true');
  await page.getByLabel("Fictional credit amount").selectOption("300");
  await page.getByRole("button", { name: "Preview demo quote" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("spending limit");
  await page.getByLabel("Fictional credit amount").selectOption("100");
  await page.getByLabel("Demo recipient").selectOption("unapproved-recipient");
  await page.getByRole("button", { name: "Preview demo quote" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("recipient restriction");
});

test("mode switches discard demo state and keep live credentials gated", async ({ page }) => {
  await page.goto("/dashboard"); await go(page, "Credential Studio");
  await page.getByRole("button", { name: "Create draft", exact: true }).click();
  await expect(page.locator(".record")).toHaveCount(5);
  await page.getByLabel("Workspace mode", { exact: true }).selectOption("live");
  await go(page, "Credential Studio");
  await expect(page.getByRole("button", { name: "Create draft", exact: true })).toBeDisabled();
  await expect(page.getByLabel("Access token", { exact: true })).toHaveValue("");
  await page.getByLabel("Access token", { exact: true }).fill("synthetic-live-test-token");
  await page.getByLabel("Workspace mode", { exact: true }).selectOption("demo");
  await expect(page.getByLabel("Access token", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Load workspace", exact: true }).click();
  await expect(page.getByText("4 synthetic credentials · 0 demo requests", { exact: true })).toBeVisible();
  await page.getByLabel("Workspace mode", { exact: true }).selectOption("live");
  await expect(page.getByLabel("Access token", { exact: true })).toHaveValue("");
});

test("demo profiles explain denied actions and resetting restores the guided workspace", async ({ page }) => {
  await page.goto("/dashboard"); await go(page, "Credential Studio");
  await page.getByLabel("Demo role profile").selectOption("issuer");
  await page.getByRole("button", { name: "Create draft", exact: true }).click();
  await go(page, "Audit Explorer");
  await page.getByRole("button", { name: "Load events" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Demo role denied");
  await page.getByRole("button", { name: "Reset demo" }).click();
  await expect(page.getByLabel("Demo role profile")).toHaveValue("operator");
  await page.getByRole("button", { name: "Load events" }).click();
  await expect(output(page)).toContainText('"mode": "browser-demo"');
});

test("demo analytics are labelled as local state and export no authenticated-session claim", async ({ page }) => {
  await page.goto("/dashboard"); await page.getByRole("button", { name: "Load workspace", exact: true }).click();
  await go(page, "Analytics");
  const panel = page.getByRole("region", { name: "Credential analytics" });
  await expect(panel).toContainText("DEMO WORKSPACE SNAPSHOT");
  await expect(panel).not.toContainText("AUTHENTICATED SNAPSHOT");
  const downloadPromise = page.waitForEvent("download");
  await panel.getByRole("button", { name: "Export aggregate CSV" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("healthtrust-demo-aggregates.csv");
  const text = await readFile((await download.path())!, "utf8");
  expect(text).toContain("browser demo workspace");
  expect(text).not.toContain("authenticated session snapshot");
});
