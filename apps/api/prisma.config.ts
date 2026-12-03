import { defineConfig } from "prisma/config";

// Prisma CLI config (migrate, generate). Tooling only: the app reads its
// configuration through src/lib/env.ts. `.env` is loaded for local use only.
if ((process.env.NODE_ENV ?? "development") === "development") {
    try {
        process.loadEnvFile(".env");
    } catch {
        // No local .env: rely on the real environment.
    }
}

export default defineConfig({
    schema: "prisma/schema.prisma",
    migrations: { path: "prisma/migrations" },
    // Optional so `prisma generate` (postinstall, CI, Docker build) works
    // without a database. migrate/deploy fail clearly when it is missing.
    datasource: { url: process.env.DATABASE_URL },
});
