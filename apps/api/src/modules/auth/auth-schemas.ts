import { z } from "zod";

/**
 * Upper bound on password length. Argon2 cost grows with input size,
 * so an unbounded field lets one request burn CPU on the API.
 */
export const PASSWORD_MAX_LENGTH = 256;

/** RFC 5321 limit for a full address. */
export const EMAIL_MAX_LENGTH = 254;

/**
 * Authoritative login input rules. The web app keeps its own lighter form
 * schema for UX; this one is the security boundary (ADR-008).
 */
export const loginRequestSchema = z.object({
    email: z
        .string()
        .trim()
        .min(1)
        .max(EMAIL_MAX_LENGTH)
        .pipe(z.email())
        .transform((email) => email.toLowerCase()),
    // No minimum beyond "present": login must not reveal password policy.
    password: z.string().min(1).max(PASSWORD_MAX_LENGTH),
    rememberMe: z.boolean().default(false),
});

export type LoginRequest = z.infer<typeof loginRequestSchema>;

/** Owner passwords set via CLI (ADR-013). Login never enforces this, only creation/reset. */
export const PASSWORD_MIN_LENGTH = 12;

export const ownerCredentialsSchema = z.object({
    email: loginRequestSchema.shape.email,
    password: z
        .string()
        .min(PASSWORD_MIN_LENGTH, `must be at least ${PASSWORD_MIN_LENGTH} characters`)
        .max(PASSWORD_MAX_LENGTH, `must be at most ${PASSWORD_MAX_LENGTH} characters`),
});

export type OwnerCredentials = z.infer<typeof ownerCredentialsSchema>;
