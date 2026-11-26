import { z } from "zod";

/**
 * The only module that reads `process.env` (ADR-003). Everything else imports `env`.
 * Parsed once at startup; an invalid environment exits the process before
 * anything listens or connects.
 */

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

const booleanString = z.enum(["true", "false"]).transform((value) => value === "true");

const originSchema = z
    .url()
    // canParse guard: zod still runs refinements after z.url() fails.
    .refine((value) => URL.canParse(value) && new URL(value).origin === value, {
        message: "must be a bare origin, e.g. https://example.com (no path or trailing slash)",
    });

export const envSchema = z
    .object({
        NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
        PORT: z.coerce.number().int().min(1).max(65_535).default(4000),
        DATABASE_URL: z
            .string()
            .regex(/^postgres(ql)?:\/\//, "must be a postgres:// or postgresql:// URL"),
        WEB_ORIGIN: originSchema,
        /** Number of reverse-proxy hops in front of the API (ADR-006). 0 = none. */
        TRUST_PROXY: z.coerce.number().int().min(0).max(10).default(0),
        /** Defaults to true in production; can only be disabled outside production. */
        COOKIE_SECURE: booleanString.optional(),
        LOG_LEVEL: z
            .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
            .default("info"),
    })
    .transform((raw) => ({
        ...raw,
        COOKIE_SECURE: raw.COOKIE_SECURE ?? raw.NODE_ENV === "production",
    }))
    .superRefine((value, ctx) => {
        if (value.NODE_ENV !== "production") return;
        if (!value.COOKIE_SECURE) {
            ctx.addIssue({
                code: "custom",
                path: ["COOKIE_SECURE"],
                message: "cannot be false in production",
            });
        }
        const web = new URL(value.WEB_ORIGIN);
        if (web.protocol !== "https:" && !LOCAL_HOSTS.has(web.hostname)) {
            ctx.addIssue({
                code: "custom",
                path: ["WEB_ORIGIN"],
                message: "must use https in production",
            });
        }
    });

export type Env = z.infer<typeof envSchema>;

/** Pure parse for tests. Error text lists variable names and rules, never values. */
export function parseEnv(source: Record<string, string | undefined>): Env {
    const result = envSchema.safeParse(source);
    if (!result.success) {
        const problems = result.error.issues.map(
            (issue) => `  - ${issue.path.join(".") || "(env)"}: ${issue.message}`,
        );
        throw new Error(`Invalid environment configuration:\n${problems.join("\n")}`);
    }
    return result.data;
}

function loadLocalEnvFile() {
    const nodeEnv = process.env.NODE_ENV ?? "development";
    // `.env` is a local-development convenience only. Production and tests get
    // their environment from the host / test runner (ADR-003).
    if (nodeEnv !== "development") return;
    try {
        // Resolves to apps/api/.env from both src/lib and dist/lib. Never overrides set variables.
        process.loadEnvFile(new URL("../../.env", import.meta.url));
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
}

function loadEnv(): Env {
    loadLocalEnvFile();
    try {
        return parseEnv(process.env);
    } catch (error) {
        // Logger depends on env, so this one message goes to stderr directly.
        console.error((error as Error).message);
        process.exit(1);
    }
}

export const env = loadEnv();
