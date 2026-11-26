import type { RequestHandler } from "express";
import { rateLimit, type Options } from "express-rate-limit";
import { errors } from "../../lib/errors.js";

const WINDOW_MS = 15 * 60 * 1000;

/** Failed attempts allowed per client IP per window. */
export const LOGIN_LIMIT_PER_IP = 10;
/** Failed attempts allowed per account per window, across all IPs. */
export const LOGIN_LIMIT_PER_EMAIL = 20;

const shared: Partial<Options> = {
    windowMs: WINDOW_MS,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    // Only failures count: brute force is throttled, but the owner is never
    // locked out by their own successful sign-ins.
    skipSuccessfulRequests: true,
    handler: (_req, _res, next) => next(errors.rateLimited()),
};

function normalizedEmail(body: unknown): string | null {
    const email = (body as { email?: unknown } | undefined)?.email;
    return typeof email === "string" && email.trim() ? email.trim().toLowerCase() : null;
}

/**
 * Two limiters on POST /auth/login (ADR-006):
 * - per IP stops one client hammering any account;
 * - per email stops a distributed attack on one account.
 * In-memory: correct for a single API instance only. Created per app so tests
 * and multiple app instances never share counters by accident.
 */
export function createLoginLimiters(): RequestHandler[] {
    const perIp = rateLimit({ ...shared, limit: LOGIN_LIMIT_PER_IP });

    const perEmail = rateLimit({
        ...shared,
        limit: LOGIN_LIMIT_PER_EMAIL,
        keyGenerator: (req) => `email:${normalizedEmail(req.body)}`,
        // Requests without an email fail validation anyway; the IP limiter covers them.
        skip: (req) => normalizedEmail(req.body) === null,
    });

    return [perIp, perEmail];
}
