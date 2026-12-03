import type { CookieOptions, Response } from "express";
import { env } from "../../lib/env.js";

/**
 * `__Host-` makes the browser enforce Secure, Path=/ and no Domain, so the
 * cookie can only ever belong to the API host (ADR-005). The prefix is only
 * valid on Secure cookies, hence the plain name for local http.
 */
export function sessionCookieName(secure: boolean): string {
    return secure ? "__Host-deski_session" : "deski_session";
}

export const SESSION_COOKIE = sessionCookieName(env.COOKIE_SECURE);

const baseOptions: CookieOptions = {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: "lax",
    path: "/",
};

/**
 * `expiresAt: null` sets a browser-session cookie (no Expires attribute).
 * The server-side session still expires on its own schedule.
 */
export function setSessionCookie(res: Response, token: string, expiresAt: Date | null) {
    res.cookie(SESSION_COOKIE, token, {
        ...baseOptions,
        ...(expiresAt ? { expires: expiresAt } : {}),
    });
}

export function clearSessionCookie(res: Response) {
    res.clearCookie(SESSION_COOKIE, baseOptions);
}

export function readSessionCookie(cookies: unknown): string | null {
    const value = (cookies as Record<string, unknown> | undefined)?.[SESSION_COOKIE];
    return typeof value === "string" && value.length > 0 ? value : null;
}
