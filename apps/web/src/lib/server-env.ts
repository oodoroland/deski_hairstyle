import { z } from "zod";

/**
 * Server-only settings: never import this from a client component (the
 * browser has no access to them, and must not). Public settings live in env.ts.
 */
const serverEnvSchema = z.object({
    /** Shared with the API, which sends it to clear the shop's cache. Optional. */
    REVALIDATE_SECRET: z.preprocess(
        (value) => (value === "" ? undefined : value),
        z.string().min(32, "must be at least 32 characters").optional(),
    ),
});

const result = serverEnvSchema.safeParse({ REVALIDATE_SECRET: process.env.REVALIDATE_SECRET });

if (!result.success) {
    const problems = result.error.issues.map(
        (issue) => `  - ${issue.path.join(".")}: ${issue.message}`,
    );
    throw new Error(`Invalid web server configuration:\n${problems.join("\n")}`);
}

export const serverEnv = result.data;
