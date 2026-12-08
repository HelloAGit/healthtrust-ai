import { defineConfig } from "@playwright/test";
export default defineConfig({ testDir: "./unit", outputDir: "./test-results/unit", workers: 1, reporter: "list" });
