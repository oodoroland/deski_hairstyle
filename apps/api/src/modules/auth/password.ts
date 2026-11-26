import { randomBytes } from "node:crypto";
import argon2 from "argon2";

/**
 * Argon2id parameters, stated explicitly so a library upgrade cannot silently
 * change them. Hashes encode their own parameters, so raising these later only
 * affects new hashes; `needsRehash` upgrades old ones on next login.
 */
const HASH_OPTIONS = {
    type: argon2.argon2id,
    memoryCost: 64 * 1024, // KiB
    timeCost: 3,
    parallelism: 4,
} as const;

export function hashPassword(password: string): Promise<string> {
    return argon2.hash(password, HASH_OPTIONS);
}

export function needsRehash(passwordHash: string): boolean {
    return argon2.needsRehash(passwordHash, HASH_OPTIONS);
}

let dummyHash: Promise<string> | undefined;

/**
 * Verifies a password. When the account does not exist, a throwaway hash is
 * verified instead so "unknown email" and "wrong password" take the same time
 * and cannot be told apart.
 */
export async function verifyPassword(
    passwordHash: string | null,
    password: string,
): Promise<boolean> {
    dummyHash ??= hashPassword(randomBytes(32).toString("hex"));
    const hash = passwordHash ?? (await dummyHash);
    const matches = await argon2.verify(hash, password);
    return passwordHash !== null && matches;
}
