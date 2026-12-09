import type { Page } from "@playwright/test";
export async function openLiveMode(page: Page) { await page.getByLabel("Workspace mode", { exact: true }).selectOption("live"); }
