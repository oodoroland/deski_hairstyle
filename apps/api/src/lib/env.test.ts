import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parseEnv } from "./env.js";

const valid = {
    DATABASE_URL: "postgresql://u:p@localhost:5432/db",
    WEB_ORIGIN: "http://localhost:3000",
};

describe("parseEnv", () => {
    it("applies defaults", () => {
        expect(parseEnv(valid)).toMatchObject({
            NODE_ENV: "development",
            PORT: 4000,
            TRUST_PROXY: 0,
            COOKIE_SECURE: false,
            LOG_LEVEL: "info",
        });
    });

    it("defaults COOKIE_SECURE to true in production", () => {
        const env = parseEnv({ ...valid, NODE_ENV: "production", WEB_ORIGIN: "https://deski.ng" });
        expect(env.COOKIE_SECURE).toBe(true);
    });

    it.each([
        ["missing DATABASE_URL", { WEB_ORIGIN: valid.WEB_ORIGIN }, "DATABASE_URL"],
        ["non-postgres DATABASE_URL", { ...valid, DATABASE_URL: "mysql://x" }, "DATABASE_URL"],
        [
            "WEB_ORIGIN with a path",
            { ...valid, WEB_ORIGIN: "http://localhost:3000/app" },
            "WEB_ORIGIN",
        ],
        [
            "WEB_ORIGIN with a trailing slash",
            { ...valid, WEB_ORIGIN: "http://localhost:3000/" },
            "WEB_ORIGIN",
        ],
        ["out-of-range PORT", { ...valid, PORT: "70000" }, "PORT"],
        ["non-boolean COOKIE_SECURE", { ...valid, COOKIE_SECURE: "yes" }, "COOKIE_SECURE"],
        [
            "insecure cookies in production",
            {
                ...valid,
                NODE_ENV: "production",
                WEB_ORIGIN: "https://deski.ng",
                COOKIE_SECURE: "false",
            },
            "COOKIE_SECURE",
        ],
        [
            "http WEB_ORIGIN in production",
            { ...valid, NODE_ENV: "production", WEB_ORIGIN: "http://deski.ng" },
            "WEB_ORIGIN",
        ],
    ])("rejects %s", (_label, source, key) => {
        expect(() => parseEnv(source)).toThrow(key);
    });

    it("never includes secret values in the error", () => {
        const secret = "postgresql-but-not-really://user:SuperSecret@host/db";
        expect(() => parseEnv({ ...valid, DATABASE_URL: secret })).toThrow(/DATABASE_URL/);
        expect(() => parseEnv({ ...valid, DATABASE_URL: secret })).not.toThrow(/SuperSecret/);
    });
});

describe("startup with an invalid environment", () => {
    it("exits non-zero before doing anything else", () => {
        const envModule = fileURLToPath(new URL("./env.ts", import.meta.url));
        const result = spawnSync(process.execPath, ["--import", "tsx", envModule], {
            env: { PATH: process.env.PATH, NODE_ENV: "test", WEB_ORIGIN: "not a url" },
            encoding: "utf8",
        });
        expect(result.status).toBe(1);
        expect(result.stderr).toContain("DATABASE_URL");
        expect(result.stderr).toContain("WEB_ORIGIN");
    });
});
