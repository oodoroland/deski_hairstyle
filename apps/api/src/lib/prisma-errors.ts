import { Prisma } from "../generated/prisma/client.js";

/**
 * Constraint violations are the real guard against races (a pre-check would
 * not be). Services catch them and turn them into AppErrors.
 */
function knownError(error: unknown, code: string): error is Prisma.PrismaClientKnownRequestError {
    return error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
}

/** Unique constraint failed. `target` narrows to a column or index name when given. */
export function isUniqueViolation(error: unknown, target?: string): boolean {
    if (!knownError(error, "P2002")) return false;
    if (!target) return true;
    return JSON.stringify(error.meta ?? {}).includes(target);
}

/** Foreign key failed: the referenced row is missing, or a restricted row is still referenced. */
export function isForeignKeyViolation(error: unknown): boolean {
    return knownError(error, "P2003");
}

/** Update or delete matched no row. */
export function isRecordNotFound(error: unknown): boolean {
    return knownError(error, "P2025");
}
