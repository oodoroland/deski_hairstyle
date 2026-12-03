import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests run the real web app against the real API and database.
 * They are the check that both apps still agree on request/response shapes.
 *
 * Requires: PostgreSQL running, an owner account, and
 * E2E_OWNER_EMAIL / E2E_OWNER_PASSWORD set to its credentials.
 */
const isCI = Boolean(process.env.CI);
// Override to run alongside local dev servers, e.g. E2E_WEB_PORT=3100 E2E_API_PORT=4100.
const WEB_PORT = process.env.E2E_WEB_PORT ?? "3000";
const API_PORT = process.env.E2E_API_PORT ?? "4000";
const WEB_URL = `http://localhost:${WEB_PORT}`;
const API_URL = `http://localhost:${API_PORT}`;

export default defineConfig({
    testDir: "./e2e",
    // Tests share one owner account and the API's in-memory rate limiter.
    fullyParallel: false,
    workers: 1,
    forbidOnly: isCI,
    retries: isCI ? 1 : 0,
    reporter: isCI ? [["list"], ["html", { open: "never" }]] : "list",
    use: {
        baseURL: WEB_URL,
        trace: "retain-on-failure",
        screenshot: "only-on-failure",
    },
    projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
    webServer: [
        {
            command: "pnpm --dir ../api exec tsx src/server.ts",
            url: `${API_URL}/health/live`,
            reuseExistingServer: !isCI,
            timeout: 60_000,
            env: { PORT: API_PORT, WEB_ORIGIN: WEB_URL },
        },
        {
            // Production build: catches issues `next dev` hides.
            command: `pnpm build && pnpm start --port ${WEB_PORT}`,
            url: `${WEB_URL}/login`,
            reuseExistingServer: !isCI,
            timeout: 180_000,
            env: { NEXT_PUBLIC_API_URL: API_URL, NEXT_DIST_DIR: ".next-e2e" },
        },
    ],
});
