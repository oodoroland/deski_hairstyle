import request from "supertest";
import type { Express } from "express";
import { createOwner } from "../modules/auth/owner-service.js";
import { SESSION_COOKIE } from "../modules/auth/session-cookie.js";

export const WEB_ORIGIN = "http://localhost:3000";
export const OWNER = { email: "owner@deski.test", password: "correct horse battery staple" };

let ipCounter = 0;
/** A fresh client IP per call, so rate-limit counters never leak between tests. */
export function uniqueIp(): string {
    ipCounter += 1;
    return `203.0.113.${ipCounter % 250}`;
}

export function createTestOwner(overrides: Partial<typeof OWNER> = {}) {
    return createOwner({ ...OWNER, ...overrides });
}

type LoginOptions = {
    email?: string;
    password?: string;
    rememberMe?: boolean;
    ip?: string;
    cookie?: string;
};

export function postLogin(app: Express, options: LoginOptions = {}) {
    const req = request(app)
        .post("/auth/login")
        .set("Origin", WEB_ORIGIN)
        .set("X-Forwarded-For", options.ip ?? uniqueIp())
        .send({
            email: options.email ?? OWNER.email,
            password: options.password ?? OWNER.password,
            ...(options.rememberMe !== undefined ? { rememberMe: options.rememberMe } : {}),
        });
    return options.cookie ? req.set("Cookie", options.cookie) : req;
}

/** Signs in and returns the `name=value` session cookie for later requests. */
export async function loginAs(app: Express, options: LoginOptions = {}): Promise<string> {
    const res = await postLogin(app, options).expect(200);
    return sessionCookieFrom(res.headers["set-cookie"]) ?? "";
}

export function sessionCookieFrom(setCookie: string | string[] | undefined): string | null {
    const header = [setCookie ?? []].flat().find((value) => value.startsWith(`${SESSION_COOKIE}=`));
    return header ? (header.split(";")[0] ?? null) : null;
}

export function rawSetCookie(setCookie: string | string[] | undefined): string {
    return [setCookie ?? []].flat().find((value) => value.startsWith(`${SESSION_COOKIE}=`)) ?? "";
}

/** Creates the owner, signs in, and returns request builders with cookie and Origin set. */
export async function signedInOwner(app: Express) {
    await createTestOwner();
    const cookie = await loginAs(app);
    const withAuth = (req: request.Test) => req.set("Cookie", cookie).set("Origin", WEB_ORIGIN);
    return {
        get: (path: string) => withAuth(request(app).get(path)),
        post: (path: string, body?: object) => withAuth(request(app).post(path)).send(body),
        patch: (path: string, body?: object) => withAuth(request(app).patch(path)).send(body),
        put: (path: string, body?: object) => withAuth(request(app).put(path)).send(body),
        delete: (path: string) => withAuth(request(app).delete(path)),
    };
}

export type OwnerClient = Awaited<ReturnType<typeof signedInOwner>>;
