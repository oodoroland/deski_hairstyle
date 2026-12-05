import { z } from "zod";

/**
 * The only module that reads `process.env` (ADR-003). Everything else imports `env`.
 * Parsed once at startup; an invalid environment exits the process before
 * anything listens or connects.
 */

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/** An empty value in .env means "not set". */
const emptyAsUndefined = <T extends z.ZodType>(schema: T) =>
    z.preprocess((value) => (value === "" ? undefined : value), schema.optional());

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
        /**
         * The web app's origin, or several separated by commas (e.g. localhost and a
         * test tunnel). Every entry is an exact origin; requests from others are refused.
         */
        WEB_ORIGIN: z
            .string()
            .transform((value) =>
                value
                    .split(",")
                    .map((origin) => origin.trim())
                    .filter(Boolean),
            )
            .pipe(z.array(originSchema).min(1, "must list at least one origin")),
        /**
         * Where the outside world reaches this API, e.g. https://api.deskihair.com or a
         * tunnel while testing. Optional; Cloudinary notifications need it.
         */
        PUBLIC_API_URL: emptyAsUndefined(
            z
                .url()
                .refine((value) => value.startsWith("https:"), "must use https")
                .transform((value) => value.replace(/\/+$/, "")),
        ),
        /** Number of reverse-proxy hops in front of the API (ADR-006). 0 = none. */
        TRUST_PROXY: z.coerce.number().int().min(0).max(10).default(0),
        /** Defaults to true in production; can only be disabled outside production. */
        COOKIE_SECURE: booleanString.optional(),
        LOG_LEVEL: z
            .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
            .default("info"),
        /**
         * The web shop's cache-clearing route (e.g. http://localhost:3000/api/revalidate)
         * and the secret both sides share. Both or neither; without them the shop
         * still updates, a minute or so after a change (its cache timer).
         */
        SHOP_REVALIDATE_URL: emptyAsUndefined(z.url()),
        REVALIDATE_SECRET: emptyAsUndefined(
            z.string().min(32, "must be at least 32 characters (e.g. openssl rand -hex 32)"),
        ),
        /** Media uploads (ADR-023). All three or none; without them uploads are switched off. */
        CLOUDINARY_CLOUD_NAME: emptyAsUndefined(z.string().regex(/^[a-z0-9_-]+$/i)),
        CLOUDINARY_API_KEY: emptyAsUndefined(z.string().regex(/^\d+$/, "must be digits")),
        CLOUDINARY_API_SECRET: emptyAsUndefined(z.string().min(10)),
    })
    .transform((raw) => ({
        ...raw,
        COOKIE_SECURE: raw.COOKIE_SECURE ?? raw.NODE_ENV === "production",
    }))
    .superRefine((value, ctx) => {
        const cloudinary = [
            value.CLOUDINARY_CLOUD_NAME,
            value.CLOUDINARY_API_KEY,
            value.CLOUDINARY_API_SECRET,
        ];
        if (cloudinary.some(Boolean) && !cloudinary.every(Boolean)) {
            ctx.addIssue({
                code: "custom",
                path: ["CLOUDINARY_CLOUD_NAME"],
                message: "set all three CLOUDINARY_ values, or none",
            });
        }
        if (Boolean(value.SHOP_REVALIDATE_URL) !== Boolean(value.REVALIDATE_SECRET)) {
            ctx.addIssue({
                code: "custom",
                path: ["SHOP_REVALIDATE_URL"],
                message: "set SHOP_REVALIDATE_URL and REVALIDATE_SECRET together, or neither",
            });
        }
        if (value.NODE_ENV !== "production") return;
        if (!value.COOKIE_SECURE) {
            ctx.addIssue({
                code: "custom",
                path: ["COOKIE_SECURE"],
                message: "cannot be false in production",
            });
        }
        const insecure = value.WEB_ORIGIN.some((origin) => {
            const web = new URL(origin);
            return web.protocol !== "https:" && !LOCAL_HOSTS.has(web.hostname);
        });
        if (insecure) {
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
