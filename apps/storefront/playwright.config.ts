import { defineConfig, devices } from "@playwright/test";
import { APP_PORT, APP_URL, BACKEND_URL, backendEnvironment, storefrontEnvironment } from "./tests/e2e/env";

// The sandbox has no downloaded Playwright browser: PLAYWRIGHT_CHROME_PATH=/usr/bin/google-chrome
const executablePath = process.env.PLAYWRIGHT_CHROME_PATH;
const launchOptions = { executablePath, args: ["--no-sandbox"] };

export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: "**/*.spec.ts",
  globalSetup: "./tests/e2e/global-setup.ts",
  // One shared backend → the tests run one after another.
  workers: 1,
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: APP_URL,
    locale: "en-GB",
    timezoneId: "Europe/Zurich",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    launchOptions,
  },
  projects: [
    { name: "desktop", testIgnore: "**/mobile.spec.ts", use: { ...devices["Desktop Chrome"], launchOptions } },
    { name: "mobile", testMatch: "**/mobile.spec.ts", use: { ...devices["Pixel 7"], launchOptions } },
  ],
  webServer: [
    {
      command: "node tests/e2e/start-backend.mjs",
      url: `${BACKEND_URL}/health`,
      timeout: 600_000,
      reuseExistingServer: false,
      env: backendEnvironment(),
    },
    {
      command: "node tests/e2e/start-storefront.mjs",
      url: `http://localhost:${APP_PORT}/robots.txt`,
      timeout: 600_000,
      reuseExistingServer: false,
      env: storefrontEnvironment(),
    },
  ],
});
