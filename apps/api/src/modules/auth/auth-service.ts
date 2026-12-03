import { errors } from "../../lib/errors.js";
import { logger } from "../../lib/logger.js";
import { prisma } from "../../lib/prisma.js";
import type { LoginRequest } from "./auth-schemas.js";
import { hashPassword, needsRehash, verifyPassword } from "./password.js";
import { resolveSessionPolicy } from "./session-policy.js";
import { createSession, revokeSession } from "./session-service.js";

export type AuthUser = { id: string; email: string };

async function authenticate(email: string, password: string): Promise<AuthUser> {
    const user = await prisma.user.findUnique({
        where: { email },
        select: { id: true, email: true, passwordHash: true },
    });

    const valid = await verifyPassword(user?.passwordHash ?? null, password);
    if (!user || !valid) throw errors.invalidCredentials();

    if (needsRehash(user.passwordHash)) {
        // Best effort: a failed upgrade must not block a valid sign-in.
        await prisma.user
            .update({
                where: { id: user.id },
                data: { passwordHash: await hashPassword(password) },
            })
            .catch((error: unknown) =>
                logger.error({ err: error, userId: user.id }, "password rehash failed"),
            );
    }

    return { id: user.id, email: user.email };
}

/**
 * Verifies credentials and opens a new session. A session token the browser
 * already holds is revoked, so repeated sign-ins never leave orphaned sessions.
 */
export async function signIn(input: LoginRequest, previousToken: string | null) {
    const user = await authenticate(input.email, input.password);
    const policy = resolveSessionPolicy(input.rememberMe);

    const session = await prisma.$transaction(async (tx) => {
        if (previousToken) await revokeSession(previousToken, tx);
        return createSession(user.id, policy.expiresAt, tx);
    });

    return {
        user,
        token: session.token,
        expiresAt: policy.expiresAt,
        persistent: policy.persistent,
    };
}

export function findUserById(id: string): Promise<AuthUser | null> {
    return prisma.user.findUnique({ where: { id }, select: { id: true, email: true } });
}
