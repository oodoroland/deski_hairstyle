import { Prisma } from "../../generated/prisma/client.js";
import { AppError, errors } from "../../lib/errors.js";
import { prisma } from "../../lib/prisma.js";
import type { OwnerCredentials } from "./auth-schemas.js";
import { hashPassword } from "./password.js";
import { revokeAllSessions } from "./session-service.js";

const STORE_NAME = "Deski Hairstyle";

/** Used by the create-owner CLI (ADR-013). Input must already be validated. */
export async function createOwner({ email, password }: OwnerCredentials) {
    const passwordHash = await hashPassword(password);
    try {
        return await prisma.$transaction(async (tx) => {
            const store = await tx.store.upsert({
                where: { singleton: true },
                update: {},
                create: { name: STORE_NAME },
            });
            return tx.user.create({
                data: { email, passwordHash, storeId: store.id },
                select: { id: true, email: true },
            });
        });
    } catch (error) {
        // Unique constraint is the real guard; a pre-check would race.
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
            throw errors.conflict("An account with this email already exists.");
        }
        throw error;
    }
}

/** Sets a new password and signs the owner out everywhere, atomically. */
export async function resetOwnerPassword({ email, password }: OwnerCredentials) {
    const passwordHash = await hashPassword(password);
    return prisma.$transaction(async (tx) => {
        const user = await tx.user.findUnique({ where: { email }, select: { id: true } });
        if (!user) throw new AppError(404, "NOT_FOUND", "No owner account with this email.");
        await tx.user.update({ where: { id: user.id }, data: { passwordHash } });
        const revokedSessions = await revokeAllSessions(user.id, tx);
        return { revokedSessions };
    });
}
