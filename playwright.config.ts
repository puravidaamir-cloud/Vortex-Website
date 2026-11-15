import { defineConfig, devices } from "@playwright/test";

/**
 * Smoke tests (brief §2): sign-in, the buyer order flow, and the admin bulk
 * price update. They run against a real database, so point DATABASE_URL at a
 * development branch, never production. Each test cleans up what it changes
 * (the test order is cancelled, which restocks it; prices are put back).
 *
 * Locally this starts its own dev server on :3300 with EMAIL_OUTBOX=1, so no
 * real email is sent. Set E2E_BASE_URL to test a running server instead.
 * Browser: the installed Microsoft Edge on Windows (no download needed);
 * elsewhere run `npx playwright install chromium` once.
 */
try {
  process.loadEnvFile(".env.local"); // seed passwords for the test accounts
} catch {
  // CI passes them as environment variables.
}

const PORT = 3300;
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`;
const channel = process.env.E2E_BROWSER_CHANNEL ?? (process.platform === "win32" ? "msedge" : undefined);

export default defineConfig({
  testDir: "tests/e2e",
  // One shared database: run the specs one after another.
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  // The dev server compiles each route on first visit.
  timeout: 180_000,
  expect: { timeout: 30_000 },
  reporter: process.env.CI ? "github" : "list",
  use: {
    ...devices["Desktop Chrome"],
    baseURL,
    navigationTimeout: 90_000,
    trace: "retain-on-failure",
    channel,
  },
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: `npx next dev --port ${PORT}`,
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 240_000,
        // Auth.js builds request URLs from AUTH_URL, so it must match this server's port.
        env: { EMAIL_OUTBOX: "1", AUTH_URL: baseURL, NEXT_PUBLIC_SITE_URL: baseURL },
      },
});
