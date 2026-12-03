import { z } from "zod";

/**
 * The only module that reads `process.env` in the web app. Values are listed
 * literally so Next.js can inline NEXT_PUBLIC_* at build time, and parsed at
 * import, so a missing or malformed value fails `next build`, not a user's browser.
 */
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

const envSchema = z.object({
    NEXT_PUBLIC_API_URL: z
        .url()
        .refine((value) => URL.canParse(value) && !new URL(value).search && !new URL(value).hash, {
            message: "must not contain a query string or fragment",
        })
        .refine(
            (value) =>
                process.env.NODE_ENV !== "production" ||
                (URL.canParse(value) &&
                    (new URL(value).protocol === "https:" ||
                        LOCAL_HOSTS.has(new URL(value).hostname))),
            { message: "must use https in production" },
        )
        .transform((value) => value.replace(/\/+$/, "")),
});

const result = envSchema.safeParse({
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
});

if (!result.success) {
    const problems = result.error.issues.map(
        (issue) => `  - ${issue.path.join(".")}: ${issue.message}`,
    );
    throw new Error(`Invalid web environment configuration:\n${problems.join("\n")}`);
}

export const env = result.data;
