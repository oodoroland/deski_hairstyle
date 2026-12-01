import { Router } from "express";
import { errors } from "../../lib/errors.js";
import { parseInput } from "../../lib/parse-input.js";
import { requireAuth } from "./auth-middleware.js";
import { loginRequestSchema } from "./auth-schemas.js";
import { findUserById, signIn } from "./auth-service.js";
import { createLoginLimiters } from "./login-limiter.js";
import { clearSessionCookie, readSessionCookie, setSessionCookie } from "./session-cookie.js";
import { revokeSession } from "./session-service.js";

/** HTTP only: parse, call the service, send JSON. No Prisma here (ADR-016). */
export function createAuthRouter(): Router {
    const router = Router();

    router.post("/login", ...createLoginLimiters(), async (req, res) => {
        const input = parseInput(loginRequestSchema, req.body);
        const result = await signIn(input, readSessionCookie(req.cookies));

        setSessionCookie(res, result.token, result.persistent ? result.expiresAt : null);
        req.log.info({ userId: result.user.id, rememberMe: input.rememberMe }, "login succeeded");
        res.status(200).json({ user: result.user });
    });

    router.get("/me", requireAuth, async (_req, res) => {
        const user = await findUserById(res.locals.auth!.userId);
        if (!user) throw errors.unauthenticated();
        res.status(200).json({ user });
    });

    // Idempotent: signing out without a valid session still clears the cookie.
    router.post("/logout", async (req, res) => {
        const token = readSessionCookie(req.cookies);
        if (token) await revokeSession(token);
        clearSessionCookie(res);
        res.status(204).end();
    });

    return router;
}
