import type { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";
import { generateSessionToken, hashSessionToken } from "./session-token.js";

type Db = Prisma.TransactionClient | typeof prisma;

/** Creates a server-side session. Only the token's SHA-256 hash is stored. */
export async function createSession(userId: string, expiresAt: Date, db: Db = prisma) {
    const { token, tokenHash } = generateSessionToken();
    await db.session.create({ data: { tokenHash, userId, expiresAt } });
    return { token, expiresAt };
}

/** Returns the live session for a token, deleting it if it has expired. */
export async function validateSession(token: string) {
    const session = await prisma.session.findUnique({
        where: { tokenHash: hashSessionToken(token) },
        select: { id: true, userId: true, expiresAt: true },
    });
    if (!session) return null;

    if (session.expiresAt <= new Date()) {
        // deleteMany: a concurrent request may already have removed it.
        await prisma.session.deleteMany({ where: { id: session.id } });
        return null;
    }
    return session;
}

export async function revokeSession(token: string, db: Db = prisma) {
    await db.session.deleteMany({ where: { tokenHash: hashSessionToken(token) } });
}

/** Signs a user out everywhere, e.g. after a password reset (ADR-005). */
export async function revokeAllSessions(userId: string, db: Db = prisma): Promise<number> {
    const { count } = await db.session.deleteMany({ where: { userId } });
    return count;
}

export async function deleteExpiredSessions(now: Date = new Date()): Promise<number> {
    const { count } = await prisma.session.deleteMany({ where: { expiresAt: { lte: now } } });
    return count;
}
