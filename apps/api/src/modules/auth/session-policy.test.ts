import { describe, expect, it } from "vitest";
import {
    REMEMBERED_SESSION_MS,
    STANDARD_SESSION_MS,
    resolveSessionPolicy,
} from "./session-policy.js";

const now = new Date("2026-11-26T10:00:00.000Z");

describe("resolveSessionPolicy", () => {
    it("issues a persistent 7-day session when remembered", () => {
        const policy = resolveSessionPolicy(true, now);
        expect(policy.persistent).toBe(true);
        expect(policy.expiresAt.getTime() - now.getTime()).toBe(REMEMBERED_SESSION_MS);
    });

    it("issues a 12-hour browser-session cookie by default", () => {
        const policy = resolveSessionPolicy(false, now);
        expect(policy.persistent).toBe(false);
        expect(policy.expiresAt.getTime() - now.getTime()).toBe(STANDARD_SESSION_MS);
    });

    it("never lets a default session outlive a remembered one", () => {
        expect(STANDARD_SESSION_MS).toBeLessThan(REMEMBERED_SESSION_MS);
    });
});
