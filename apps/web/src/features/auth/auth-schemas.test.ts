import { describe, expect, it } from "vitest";
import { currentUserResponseSchema, loginFormSchema } from "./auth-schemas";

describe("loginFormSchema", () => {
    it("trims the email but leaves the password untouched", () => {
        expect(
            loginFormSchema.parse({ email: " a@b.co ", password: " p ", rememberMe: false }),
        ).toEqual({
            email: "a@b.co",
            password: " p ",
            rememberMe: false,
        });
    });
});

describe("currentUserResponseSchema", () => {
    it("accepts the API response and ignores extra fields", () => {
        const body = { user: { id: "u1", email: "a@b.co", createdAt: "2026-01-01" } };
        expect(currentUserResponseSchema.parse(body)).toEqual({
            user: { id: "u1", email: "a@b.co" },
        });
    });

    it("rejects a response missing a field the web reads", () => {
        expect(currentUserResponseSchema.safeParse({ user: { id: "u1" } }).success).toBe(false);
    });
});
