import { defineConfig, devices } from "@playwright/test";

// Started by ../backend/scripts/e2e.sh on its disposable stack: the tests create accounts and orders,
// so they refuse to guess an address and never run against a developer's own servers.
if (!process.env.E2E_VENDOR_URL || !process.env.E2E_DISH_URL) {
  throw new Error("Run the browser tests with `make e2e` in the backend repository.");
}

export default defineConfig({
  testDir: "./e2e",
  testMatch: "*.e2e.ts",
  // One stack and one database; a retry would only hide an unstable test.
  workers: 1,
  retries: 0,
  forbidOnly: Boolean(process.env.CI),
  timeout: 90_000,
  expect: { timeout: 15_000 },
  reporter: "list",
  outputDir: "./test-results",
  use: {
    ...devices["Desktop Chrome"],
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
    // The installed Chrome; set E2E_BROWSER_CHANNEL=chromium for Playwright's own browser.
    channel: process.env.E2E_BROWSER_CHANNEL ?? "chrome",
    locale: "ru-RU",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
});
