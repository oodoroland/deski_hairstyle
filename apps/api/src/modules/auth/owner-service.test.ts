import { describe, expect, it } from "vitest";
import { prisma } from "../../lib/prisma.js";
import { OWNER, createTestOwner } from "../../test/helpers.js";
import { ownerCredentialsSchema } from "./auth-schemas.js";
import { createOwner, resetOwnerPassword } from "./owner-service.js";
import { createSession } from "./session-service.js";
import { verifyPassword } from "./password.js";

describe("owner service", () => {
    it("creates the store and owner with an Argon2id hash", async () => {
        const owner = await createTestOwner();
        const row = await prisma.user.findUniqueOrThrow({ where: { id: owner.id } });
        expect(row.passwordHash).toMatch(/^\$argon2id\$/);
        expect(await prisma.store.count()).toBe(1);
    });

    it("rejects a duplicate email with a conflict, even when created concurrently", async () => {
        const results = await Promise.allSettled([createOwner(OWNER), createOwner(OWNER)]);
        expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
        expect(results.find((r) => r.status === "rejected")).toMatchObject({
            reason: { status: 409 },
        });
        expect(await prisma.user.count()).toBe(1);
    });

    it("resets the password and revokes every session atomically", async () => {
        const owner = await createTestOwner();
        await createSession(owner.id, new Date(Date.now() + 60_000));
        await createSession(owner.id, new Date(Date.now() + 60_000));

        const result = await resetOwnerPassword({
            email: OWNER.email,
            password: "a brand new passphrase",
        });

        expect(result.revokedSessions).toBe(2);
        expect(await prisma.session.count()).toBe(0);
        const row = await prisma.user.findUniqueOrThrow({ where: { id: owner.id } });
        expect(await verifyPassword(row.passwordHash, "a brand new passphrase")).toBe(true);
        expect(await verifyPassword(row.passwordHash, OWNER.password)).toBe(false);
    });

    it("reports an unknown email on reset", async () => {
        await expect(
            resetOwnerPassword({ email: "nobody@deski.test", password: "x".repeat(12) }),
        ).rejects.toMatchObject({
            status: 404,
        });
    });

    it("requires owner passwords of at least 12 characters", () => {
        expect(
            ownerCredentialsSchema.safeParse({ email: "a@b.co", password: "x".repeat(11) }).success,
        ).toBe(false);
        expect(
            ownerCredentialsSchema.safeParse({ email: "a@b.co", password: "x".repeat(12) }).success,
        ).toBe(true);
    });
});
