import { z } from "zod";

/**
 * Web-side auth shapes. The API owns the real rules (apps/api auth-schemas.ts);
 * these exist for form feedback and to check responses the web reads.
 * When an API response shape changes, update this file in the same PR.
 */

/** Mirrors the API cap for early feedback. Not a security control. Never set it as the
 * input maxLength: browsers silently truncate pasted passwords, causing a confusing 401. */
export const PASSWORD_MAX_LENGTH = 256;

export const loginFormSchema = z.object({
    email: z
        .string()
        .trim()
        .min(1, "Email is required.")
        .pipe(z.email("Enter a valid email address.")),
    password: z
        .string()
        .min(1, "Password is required.")
        .max(PASSWORD_MAX_LENGTH, "Password is too long."),
    rememberMe: z.boolean(),
});

export type LoginFormValues = z.input<typeof loginFormSchema>;
export type LoginCredentials = z.output<typeof loginFormSchema>;

/** Only the fields the web reads from `GET /auth/me`. Extra fields are ignored. */
export const currentUserResponseSchema = z.object({
    user: z.object({
        id: z.string(),
        email: z.string(),
    }),
});

export type AuthUser = z.infer<typeof currentUserResponseSchema>["user"];
