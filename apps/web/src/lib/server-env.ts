import { z } from "zod";

/**
 * Server-only settings: never import this from a client component (the
 * browser has no access to them, and must not). Public settings live in env.ts.
 */
const optional = <T extends z.ZodType>(schema: T) =>
    z.preprocess((value) => (value === "" ? undefined : value), schema.optional());

const serverEnvSchema = z.object({
    /**
     * The API as this server reaches it (e.g. http://api:4000 inside Docker), so
     * shop pages skip the public internet and the proxy. Defaults to NEXT_PUBLIC_API_URL.
     */
    API_INTERNAL_URL: optional(z.url().transform((value) => value.replace(/\/+$/, ""))),
    /** Shared with the API, which sends it to clear the shop's cache. Optional. */
    REVALIDATE_SECRET: optional(z.string().min(32, "must be at least 32 characters")),
});

const result = serverEnvSchema.safeParse({
    API_INTERNAL_URL: process.env.API_INTERNAL_URL,
    REVALIDATE_SECRET: process.env.REVALIDATE_SECRET,
});

if (!result.success) {
    const problems = result.error.issues.map(
        (issue) => `  - ${issue.path.join(".")}: ${issue.message}`,
    );
    throw new Error(`Invalid web server configuration:\n${problems.join("\n")}`);
}

export const serverEnv = result.data;
