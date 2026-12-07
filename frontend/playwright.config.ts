import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "./tests", workers: 1, reporter: "list", use: { baseURL: "http://127.0.0.1:3002", trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }, { name: "mobile", use: { ...devices["iPhone 13"], defaultBrowserType: "chromium" } }],
  webServer: [
    { command: "npm run dev -- --hostname 127.0.0.1 --port 3002", url: "http://127.0.0.1:3002", reuseExistingServer: false,
      env: { NEXT_PUBLIC_API_URL: "", BACKEND_URL: "http://127.0.0.1:8001", NEXT_DIST_DIR: ".next-e2e" } },
    { command: process.env.E2E_PYTHON ? `\"${process.env.E2E_PYTHON}\" backend/e2e_server.py` : "python backend/e2e_server.py", cwd: "..", url: "http://127.0.0.1:8001/health", reuseExistingServer: false },
  ],
});
