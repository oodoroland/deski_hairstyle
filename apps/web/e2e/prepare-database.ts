/**
 * Runs before the e2e API starts (playwright.config.ts): migrates the e2e
 * database, empties it, creates the run's owner and gives the shop a WhatsApp
 * number, so every run starts from the same place and never touches the dev
 * database. Run by Node directly (it strips
 * the types), so it imports nothing from the app.
 */
import { execFileSync } from "node:child_process";

const databaseUrl = process.env.DATABASE_URL ?? "";
const name = URL.canParse(databaseUrl) ? new URL(databaseUrl).pathname.slice(1) : "";
// It empties every table: refuse anything not clearly the e2e database.
if (!name.endsWith("_e2e")) {
    throw new Error(`Refusing to prepare "${name}": the e2e database name must end with _e2e.`);
}

const api = { cwd: "../api", env: process.env, stdio: "inherit" } as const;
/** The shop's WhatsApp number in every run; shop.spec.ts expects it in wa.me links. */
const E2E_WHATSAPP = "+2348039990000";

// Creates the database if it is missing, then applies migrations.
execFileSync("pnpm", ["exec", "prisma", "migrate", "deploy"], api);

const EMPTY_ALL = `
DO $$
DECLARE tables text; seq record;
BEGIN
    SELECT string_agg(format('%I', tablename), ', ') INTO tables
    FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations';
    IF tables IS NOT NULL THEN
        EXECUTE 'TRUNCATE ' || tables || ' RESTART IDENTITY CASCADE';
    END IF;
    FOR seq IN SELECT sequencename FROM pg_sequences WHERE schemaname = 'public' LOOP
        EXECUTE format('ALTER SEQUENCE %I RESTART', seq.sequencename);
    END LOOP;
END $$;`;
execFileSync("pnpm", ["exec", "prisma", "db", "execute", "--stdin"], {
    ...api,
    input: EMPTY_ALL,
    stdio: ["pipe", "inherit", "inherit"],
});

const email = process.env.E2E_OWNER_EMAIL ?? "";
const password = process.env.E2E_OWNER_PASSWORD ?? "";
execFileSync("pnpm", ["exec", "tsx", "src/scripts/create-owner.ts"], {
    ...api,
    input: `${email}\n${password}\n${password}\n`,
    stdio: ["pipe", "ignore", "inherit"],
});

// The shop has its WhatsApp number from the start. Shop pages keep the shop's
// details a minute (shop-api.ts), so a spec that saved it mid-run could still
// be served the copy an earlier spec saw without it.
execFileSync("pnpm", ["exec", "prisma", "db", "execute", "--stdin"], {
    ...api,
    input: `UPDATE "Store" SET "whatsappPhone" = '${E2E_WHATSAPP}';`,
    stdio: ["pipe", "inherit", "inherit"],
});
console.log(`e2e database ${name} ready.`);
