import { defineConfig } from "vitest/config";
import { TEST_DATABASE_URL } from "./src/test/test-database.ts";

export default defineConfig({
    test: {
        environment: "node",
        include: ["src/**/*.test.ts"],
        globalSetup: ["./src/test/global-setup.ts"],
        setupFiles: ["./src/test/setup.ts"],
        // One shared database: run files serially for deterministic state (docs/plan.md).
        fileParallelism: false,
        testTimeout: 20_000,
        env: {
            NODE_ENV: "test",
            DATABASE_URL: TEST_DATABASE_URL,
            WEB_ORIGIN: "http://localhost:3000",
            TRUST_PROXY: "1",
            COOKIE_SECURE: "false",
            LOG_LEVEL: "silent",
            // Fake: signing is local, so tests never reach Cloudinary.
            CLOUDINARY_CLOUD_NAME: "deski-test",
            CLOUDINARY_API_KEY: "123456789012345",
            CLOUDINARY_API_SECRET: "test-only-not-a-real-secret",
        },
    },
});
