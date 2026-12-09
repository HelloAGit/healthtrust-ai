import { openLiveMode } from "./live-mode";
import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("colourful sample analytics filter, export aggregates and remain clearly illustrative", async ({ page }, testInfo) => {
  await page.goto("/dashboard");
  await openLiveMode(page);
  await expect(page.getByRole("button", { name: "Start quick tutorial" })).toBeVisible();
  await page.getByRole("navigation", { name: "Workspace navigation" }).getByRole("button", { name: "Analytics", exact: true }).click();
  const panel = page.getByRole("region", { name: "Credential analytics" });
  await expect(panel).toContainText("ILLUSTRATIVE · SYNTHETIC");
  await expect(panel).toContainText("not platform activity");
  await expect(panel.getByRole("img")).toHaveCount(3);
  await expect(panel.getByRole("option", { name: "Authenticated session", exact: true })).toBeDisabled();
  await page.screenshot({ path: `../work/analytics-${testInfo.project.name}.png`, fullPage: true });
  await panel.getByLabel("Analytics category").selectOption("mandatory-training");
  await expect(panel.getByRole("img", { name: "Credential mix: Training 9", exact: true })).toBeVisible();
  await panel.getByLabel("Bar order").selectOption("count");
  await panel.getByText("Inspect accessible chart data", { exact: true }).click();
  await expect(panel.getByRole("table")).toBeVisible();
  const downloadPromise = page.waitForEvent("download");
  await panel.getByRole("button", { name: "Export aggregate CSV" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("healthtrust-sample-aggregates.csv");
  const csv = await readFile((await download.path())!, "utf8");
  expect(csv).toContain('"synthetic illustration","Credential mix","Training","9"');
  expect(csv).not.toContain("Bearer");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("session analytics never substitute samples when authentication is cleared", async ({ page }) => {
  await page.route("**/api/backend/v2/overview", route => route.fulfill({ json: {
    tenant: "synthetic-chart-tenant", subject: "synthetic-verifier", roles: ["verifier"], issuer_did: "", schema_url: "", metadata_url: "",
    credentials: [{ id: "PRIVATE_RECORD_DO_NOT_EXPORT", state: "draft", attributes: { category: "mandatory-training" }, holder_subject: "PRIVATE_HOLDER" }],
    requests: [{ id: "PRIVATE_REQUEST", state: "verified", category: "mandatory-training", expires_at: 0 }],
  } }));
  await page.goto("/dashboard");
  await openLiveMode(page);
  await page.getByLabel("Access token", { exact: true }).fill("synthetic-chart-session-token");
  await page.getByRole("button", { name: "Load workspace" }).click();
  await expect(page.getByText("synthetic-verifier · verifier", { exact: true })).toBeVisible();
  await page.getByRole("navigation", { name: "Workspace navigation" }).getByRole("button", { name: "Analytics", exact: true }).click();
  const panel = page.getByRole("region", { name: "Credential analytics" });
  await panel.getByLabel("Chart data source").selectOption("session");
  await expect(panel).toContainText("AUTHENTICATED SNAPSHOT");
  await expect(panel.getByRole("img", { name: /Credential mix:.*Training 1/ })).toBeVisible();
  const downloadPromise = page.waitForEvent("download");
  await panel.getByRole("button", { name: "Export aggregate CSV" }).click();
  const csv = await readFile((await (await downloadPromise).path())!, "utf8");
  expect(csv).toContain("authenticated session snapshot");
  expect(csv).not.toContain("PRIVATE_");
  expect(csv).not.toContain("synthetic-chart-session-token");
  await page.getByLabel("Access token", { exact: true }).fill("");
  await expect(panel).toContainText("Session no longer loaded. Sample data has not been substituted.");
  await expect(panel.getByRole("button", { name: "Export aggregate CSV" })).toBeDisabled();
  await expect(panel.getByRole("img", { name: /Credential mix:.*Training 0/ })).toBeVisible();
});

test("hypothetical policy lab cannot display a real credential verification", async ({ page }) => {
  await page.goto("/dashboard");
  await openLiveMode(page);
  await page.getByRole("navigation", { name: "Workspace navigation" }).getByRole("button", { name: "Analytics", exact: true }).click();
  const lab = page.getByRole("region", { name: "Hypothetical policy lab" });
  await lab.getByRole("button", { name: "Evaluate hypothetical scenario" }).click();
  await expect(lab.getByRole("heading", { name: "Scenario remains blocked" })).toBeVisible();
  await lab.getByLabel("Policy scenario").selectOption("human-review");
  await lab.getByRole("button", { name: "Evaluate hypothetical scenario" }).click();
  await expect(lab.getByRole("heading", { name: "Scenario would proceed to human review" })).toBeVisible();
  await expect(lab).toContainText("No credential was verified.");
  await lab.getByRole("checkbox", { name: /Assume a valid wallet-generated proof/ }).uncheck();
  await expect(lab.getByRole("heading", { name: "Scenario would proceed to human review" })).toHaveCount(0);
  await lab.getByRole("button", { name: "Evaluate hypothetical scenario" }).click();
  await expect(lab.getByRole("heading", { name: "Scenario remains blocked" })).toBeVisible();
});

test("tutorial opens four short steps and routes to real app features", async ({ page }, testInfo) => {
  const errors: string[] = []; page.on("pageerror", error => errors.push(error.message));
  await page.goto("/dashboard");
  await openLiveMode(page);
  await page.getByRole("button", { name: "Start quick tutorial" }).click();
  await expect(page.getByRole("heading", { name: "Tutorial", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Open synthetic journey" })).toHaveAttribute("href", "/demo");
  for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Next step", exact: true }).click();
  await expect(page.getByText("4 of 4 steps opened", { exact: false })).toBeVisible();
  await expect(page.getByRole("button", { name: "Next step", exact: true })).toBeDisabled();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: `../work/tutorial-${testInfo.project.name}.png`, fullPage: true });
  await page.getByRole("button", { name: "Open Credential Studio", exact: false }).click();
  await expect(page.getByRole("heading", { name: "Credential Studio", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Create draft", exact: true })).toBeDisabled();
  expect(errors).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
