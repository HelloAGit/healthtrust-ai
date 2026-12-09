import { openLiveMode } from "./live-mode";
import { test, expect } from "@playwright/test";

test("unconfigured Anthropic is visibly gated and the endpoint fails closed", async ({ page, request }) => {
  expect((await (await request.get("/api/ai/explain")).json()).ready).toBe(false);
  expect((await request.post("/api/ai/explain", { data: { agent: "verification", scenario: "no-proof" } })).status()).toBe(503);
  await page.goto("/dashboard");
  await openLiveMode(page);
  await page.getByRole("navigation").getByRole("button", { name: /Agent Playground/ }).click();
  const section = page.getByRole("region", { name: "Anthropic agent explanations" });
  await expect(section).toContainText("Setup required");
  await expect(section.getByRole("button", { name: "Generate live explanation" })).toBeDisabled();
  await expect(section.getByRole("heading", { name: "Anthropic response · advisory only" })).toHaveCount(0);
});

test("mocked explanation renders as advisory plain text and sends only the selected scenario", async ({ page }) => {
  let submitted: unknown;
  await page.route("**/api/ai/explain", async route => {
    if (route.request().method() === "GET") return route.fulfill({ json: { ready: true } });
    submitted = route.request().postDataJSON();
    expect(route.request().headers().authorization).toBe("Bearer synthetic-owner-token");
    return route.fulfill({ json: { mode: "live-anthropic", advisory_only: true,
      explanation: "<script>window.injected = true</script> Advisory fixture: no proof available.", model: "mock-provider-model", usage: { input_tokens: 100, output_tokens: 20 } } });
  });
  await page.goto("/dashboard");
  await openLiveMode(page);
  await page.getByRole("navigation").getByRole("button", { name: /Agent Playground/ }).click();
  const section = page.getByRole("region", { name: "Anthropic agent explanations" });
  await expect(section).toContainText("connection not yet tested");
  await expect(section.getByRole("button", { name: "Generate live explanation" })).toBeDisabled();
  await section.getByLabel("Explanation agent", { exact: true }).selectOption("audit");
  await section.getByLabel("Synthetic explanation scenario").selectOption("unanchored-audit");
  await section.getByLabel("AI explanation access token").fill("synthetic-owner-token");
  await section.getByRole("button", { name: "Generate live explanation" }).click();
  await expect(section.getByRole("heading", { name: "Anthropic response · advisory only" })).toBeVisible();
  await expect(section).toContainText("<script>window.injected = true</script>");
  expect(await page.evaluate(() => "injected" in window)).toBe(false);
  expect(submitted).toEqual({ agent: "audit", scenario: "unanchored-audit" });
  await section.getByLabel("Explanation agent", { exact: true }).selectOption("compliance");
  await expect(section.getByRole("heading", { name: "Anthropic response · advisory only" })).toHaveCount(0);
});

test("a rejected explanation never displays a successful provider response", async ({ page }) => {
  await page.route("**/api/ai/explain", route => route.fulfill({ status: route.request().method() === "GET" ? 200 : 401,
    json: route.request().method() === "GET" ? { ready: true } : { detail: "A valid AI explanation access token is required." } }));
  await page.goto("/dashboard");
  await openLiveMode(page);
  await page.getByRole("navigation").getByRole("button", { name: /Agent Playground/ }).click();
  const section = page.getByRole("region", { name: "Anthropic agent explanations" });
  await section.getByLabel("AI explanation access token").fill("wrong-token");
  await section.getByRole("button", { name: "Generate live explanation" }).click();
  await expect(section.getByRole("alert")).toContainText("valid AI explanation access token");
  await expect(section.getByRole("heading", { name: "Anthropic response · advisory only" })).toHaveCount(0);
});
