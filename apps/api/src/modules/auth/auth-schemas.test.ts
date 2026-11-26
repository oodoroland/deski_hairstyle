import { describe, expect, it } from "vitest";
import { EMAIL_MAX_LENGTH, PASSWORD_MAX_LENGTH, loginRequestSchema } from "./auth-schemas.js";

describe("loginRequestSchema", () => {
    it("normalizes email and defaults rememberMe to false", () => {
        const result = loginRequestSchema.parse({ email: "  Owner@Deski.NG ", password: "x" });
        expect(result).toEqual({ email: "owner@deski.ng", password: "x", rememberMe: false });
    });

    it("keeps the password exactly as typed", () => {
        const result = loginRequestSchema.parse({ email: "a@b.co", password: "  spaced  " });
        expect(result.password).toBe("  spaced  ");
    });

    it("strips unknown keys", () => {
        const result = loginRequestSchema.parse({ email: "a@b.co", password: "x", isAdmin: true });
        expect(result).not.toHaveProperty("isAdmin");
    });

    it.each([
        ["empty email", { email: "", password: "x" }],
        ["invalid email", { email: "not-an-email", password: "x" }],
        ["oversized email", { email: `${"a".repeat(EMAIL_MAX_LENGTH)}@b.co`, password: "x" }],
        ["empty password", { email: "a@b.co", password: "" }],
        ["oversized password", { email: "a@b.co", password: "x".repeat(PASSWORD_MAX_LENGTH + 1) }],
        ["non-string email", { email: 1, password: "x" }],
        ["non-boolean rememberMe", { email: "a@b.co", password: "x", rememberMe: "yes" }],
        ["missing body fields", {}],
        ["array body", []],
        ["null body", null],
    ])("rejects %s", (_label, input) => {
        expect(loginRequestSchema.safeParse(input).success).toBe(false);
    });
});
