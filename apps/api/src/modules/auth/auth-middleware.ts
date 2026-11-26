import type { RequestHandler } from "express";
import { errors } from "../../lib/errors.js";
import { clearSessionCookie, readSessionCookie } from "./session-cookie.js";
import { validateSession } from "./session-service.js";

/**
 * Authenticates the request from the session cookie and exposes
 * `res.locals.auth`. Mount once per router, never per route (docs/plan.md).
 */
export const requireAuth: RequestHandler = async (req, res, next) => {
    const token = readSessionCookie(req.cookies);
    if (!token) return next(errors.unauthenticated());

    const session = await validateSession(token);
    if (!session) {
        // Tell the browser to drop a cookie that can never work again.
        clearSessionCookie(res);
        return next(errors.unauthenticated());
    }

    res.locals.auth = { userId: session.userId, sessionId: session.id };
    next();
};
