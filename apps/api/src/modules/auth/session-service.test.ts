import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "../../lib/prisma.js";
import { createTestOwner } from "../../test/helpers.js";
import { sessionCookieName } from "./session-cookie.js";
import {
    createSession,
    deleteExpiredSessions,
    revokeAllSessions,
    validateSession,
} from "./session-service.js";

let userId: string;
const hour = 60 * 60 * 1000;

beforeEach(async () => {
    userId = (await createTestOwner()).id;
});

describe("session service", () => {
    it("stores only a hash of the token", async () => {
        const { token } = await createSession(userId, new Date(Date.now() + hour));
        const row = await prisma.session.findFirstOrThrow();
        expect(row.tokenHash).not.toBe(token);
        expect(row.tokenHash).toMatch(/^[a-f0-9]{64}$/);
    });

    it("validates a live session and rejects an expired one", async () => {
        const live = await createSession(userId, new Date(Date.now() + hour));
        const expired = await createSession(userId, new Date(Date.now() - 1));
        expect(await validateSession(live.token)).toMatchObject({ userId });
        expect(await validateSession(expired.token)).toBeNull();
    });

    it("handles concurrent validation of the same expired session", async () => {
        const { token } = await createSession(userId, new Date(Date.now() - 1));
        await expect(
            Promise.all([validateSession(token), validateSession(token)]),
        ).resolves.toEqual([null, null]);
    });

    it("cleanup deletes only expired sessions", async () => {
        await createSession(userId, new Date(Date.now() - hour));
        await createSession(userId, new Date(Date.now() + hour));
        expect(await deleteExpiredSessions()).toBe(1);
        expect(await prisma.session.count()).toBe(1);
    });

    it("revokeAllSessions signs a user out everywhere", async () => {
        await createSession(userId, new Date(Date.now() + hour));
        await createSession(userId, new Date(Date.now() + hour));
        expect(await revokeAllSessions(userId)).toBe(2);
        expect(await prisma.session.count()).toBe(0);
    });
});

describe("sessionCookieName", () => {
    it("uses the __Host- prefix only for Secure cookies", () => {
        expect(sessionCookieName(true)).toBe("__Host-deski_session");
        expect(sessionCookieName(false)).toBe("deski_session");
    });
});
