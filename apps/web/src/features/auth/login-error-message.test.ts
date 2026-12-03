import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api-error";
import { getLoginErrorMessage } from "./login-error-message";

describe("getLoginErrorMessage", () => {
    it.each([
        [new ApiError(401, "HTTP_ERROR", "server text"), "Invalid email or password."],
        [
            new ApiError(429, "HTTP_ERROR", "x"),
            "Too many sign-in attempts. Please wait a few minutes and try again.",
        ],
        [
            new ApiError(0, "NETWORK_ERROR", "x"),
            "We couldn't reach the server. Check your connection and try again.",
        ],
        [new ApiError(0, "TIMEOUT", "x"), "The server took too long to respond. Please try again."],
        [
            new ApiError(500, "INTERNAL", "stack trace here"),
            "Something went wrong on our side. Please try again.",
        ],
        [new Error("boom"), "Something went wrong. Please try again."],
    ])("maps %o", (error, expected) => {
        expect(getLoginErrorMessage(error)).toBe(expected);
    });
});
