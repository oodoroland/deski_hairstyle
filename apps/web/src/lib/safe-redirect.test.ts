import { describe, expect, it } from "vitest";
import { DEFAULT_AFTER_LOGIN_PATH, getSafeRedirect } from "./safe-redirect";

describe("getSafeRedirect", () => {
    it.each([
        ["/dashboard", "/dashboard"],
        ["/dashboard/orders?status=paid#top", "/dashboard/orders?status=paid#top"],
        ["/dashboard/../dashboard/products", "/dashboard/products"],
    ])("allows same-origin path %s", (input, expected) => {
        expect(getSafeRedirect(input)).toBe(expected);
    });

    it.each([
        undefined,
        "",
        "dashboard",
        "//evil.com",
        "/\\evil.com",
        "/\t/evil.com",
        "https://evil.com",
        "javascript:alert(1)",
        "/login",
        "/login?next=/dashboard",
    ])("falls back for unsafe target %j", (input) => {
        expect(getSafeRedirect(input)).toBe(DEFAULT_AFTER_LOGIN_PATH);
    });

    it("ignores repeated query params", () => {
        expect(getSafeRedirect(["/dashboard/a", "/dashboard/b"])).toBe(DEFAULT_AFTER_LOGIN_PATH);
    });
});
