import { defineConfig, devices } from "@playwright/test";
import { owner } from "./e2e/owner";

/**
 * End-to-end tests run the real web app against the real API, on a database
 * of their own: emptied and given its own owner before every run
 * (e2e/prepare-database.ts), so the dev database never sees test data.
 *
 * Requires: PostgreSQL running (the local docker one by default). Own ports,
 * so the run never reuses the dev servers on 3000 and 4000.
 */
const isCI = Boolean(process.env.CI);
const WEB_PORT = process.env.E2E_WEB_PORT ?? "3100";
const API_PORT = process.env.E2E_API_PORT ?? "4100";
const DATABASE_URL =
    process.env.E2E_DATABASE_URL ??
    "postgresql://deski:local_dev_password@localhost:5433/deski_e2e";
const WEB_URL = `http://localhost:${WEB_PORT}`;
const API_URL = `http://localhost:${API_PORT}`;
/** The API clears the shop's cache after each change, as in production. Test-only value. */
const REVALIDATE_SECRET = "e2e-revalidate-secret-0123456789abcdef";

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
            // Never reused: each run must start from a freshly emptied database.
            command: "node e2e/prepare-database.ts && pnpm --dir ../api exec tsx src/server.ts",
            url: `${API_URL}/health/live`,
            reuseExistingServer: false,
            timeout: 120_000,
            env: {
                PORT: API_PORT,
                WEB_ORIGIN: WEB_URL,
                DATABASE_URL,
                SHOP_REVALIDATE_URL: `${WEB_URL}/api/revalidate`,
                REVALIDATE_SECRET,
                E2E_OWNER_EMAIL: owner.email,
                E2E_OWNER_PASSWORD: owner.password,
            },
        },
        {
            // Production build: catches issues `next dev` hides.
            command: `pnpm build && pnpm start --port ${WEB_PORT}`,
            url: `${WEB_URL}/login`,
            reuseExistingServer: !isCI,
            timeout: 180_000,
            env: { NEXT_PUBLIC_API_URL: API_URL, NEXT_DIST_DIR: ".next-e2e", REVALIDATE_SECRET },
        },
    ],
});
