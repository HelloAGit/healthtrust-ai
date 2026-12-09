import { openLiveMode } from "./live-mode";
import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import path from "node:path";
const token = (role: string) => readFileSync(path.resolve("../work/e2e", `${role}.token`), "utf8");

test("same-origin bridge authenticates and blocks legacy routes and foreign origins", async ({ request }) => {
  expect((await request.get("/api/backend/health")).ok()).toBe(true);
  expect((await request.get("/api/backend/v2/overview")).status()).toBe(401);
  expect((await request.get("/api/backend/v2/overview", { headers: { Authorization: `Bearer ${token("verifier")}` } })).ok()).toBe(true);
  expect((await request.get("/api/backend/v1/wallet")).status()).toBe(404);
  expect((await request.post("/api/backend/mcp", { headers: { Origin: "https://evil.example" }, data: {} })).status()).toBe(403);
  expect((await request.post("/api/backend/mcp", { data: { oversized: "a".repeat(200_001) } })).status()).toBe(413);
});

test("workspace navigation and disabled spending are honest", async ({ page }) => {
  const errors: string[] = []; page.on("pageerror", e => errors.push(e.message));
  await page.goto("/dashboard");
  await openLiveMode(page);
  await expect(page.getByRole("heading", { name: "Overview", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Load workspace" })).toBeDisabled();
  const nav = page.getByRole("navigation", { name: "Workspace navigation" });
  for (const name of ["Analytics", "Tutorial", "Credential Studio", "Proof Requests", "Agent Registry", "Agent Playground", "Governance Centre", "Audit Explorer", "Payments"]) {
    await nav.getByRole("button", { name: new RegExp(name) }).click();
    await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
  }
  await expect(page.getByRole("heading", { name: "Payments are disabled" })).toBeVisible();
  expect(errors).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("authenticated request, holder preview, consent gate and deterministic policy", async ({ page }) => {
  await page.goto("/dashboard");
  await openLiveMode(page);
  await page.getByLabel("Access token", { exact: true }).fill(token("verifier"));
  await page.getByRole("button", { name: "Load workspace" }).click();
  await expect(page.getByText("synthetic-verifier · verifier", { exact: true })).toBeVisible();
  await page.getByRole("navigation").getByRole("button", { name: /Proof Requests/ }).click();
  await page.getByRole("button", { name: "Create five-minute request" }).click();
  await expect(page.getByLabel("Request ID", { exact: true })).not.toHaveValue("");
  const id = await page.getByLabel("Request ID", { exact: true }).inputValue();
  await page.getByRole("button", { name: "Evaluate technical policy" }).click();
  await expect(page.locator(".response pre")).toContainText('"technical_checks_satisfied": false');
  await page.getByLabel("Access token", { exact: true }).fill(token("holder"));
  await page.getByRole("button", { name: "Load workspace" }).click();
  await expect(page.getByText("synthetic-holder · holder", { exact: true })).toBeVisible();
  await page.getByLabel("Request ID", { exact: true }).fill(id);
  await page.getByRole("button", { name: "Preview requested disclosure" }).click();
  await expect(page.getByLabel("I consent to this purpose and these exact statements")).toBeVisible();
  await expect(page.getByRole("button", { name: "Prove with wallet & verify" })).toBeDisabled();
  await page.getByLabel("I consent to this purpose and these exact statements").check();
  await expect(page.getByRole("button", { name: "Prove with wallet & verify" })).toBeDisabled();
});
