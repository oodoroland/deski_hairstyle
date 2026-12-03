import { execFileSync } from "node:child_process";
import pg from "pg";
import { TEST_DATABASE_URL } from "./test-database.js";

/**
 * Runs once before the suite: creates the test database if needed and applies
 * migrations with `prisma migrate deploy` (the same command production uses).
 */
export default async function setup() {
    const url = new URL(TEST_DATABASE_URL);
    const database = url.pathname.slice(1);

    // Tests truncate tables. Refuse anything that is not clearly a test database.
    if (!database.endsWith("_test")) {
        throw new Error(
            `Refusing to run tests against "${database}": database name must end with _test.`,
        );
    }

    const maintenanceUrl = new URL(url);
    maintenanceUrl.pathname = "/postgres";
    const client = new pg.Client({ connectionString: maintenanceUrl.toString() });
    await client.connect();
    try {
        const { rowCount } = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", [
            database,
        ]);
        if (!rowCount) await client.query(`CREATE DATABASE "${database.replaceAll('"', "")}"`);
    } finally {
        await client.end();
    }

    execFileSync("prisma", ["migrate", "deploy"], {
        stdio: "pipe",
        env: { ...process.env, NODE_ENV: "test", DATABASE_URL: TEST_DATABASE_URL },
    });
}
