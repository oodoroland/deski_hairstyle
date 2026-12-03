import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../app.js";
import { prisma } from "../../lib/prisma.js";
import {
    OWNER,
    WEB_ORIGIN,
    createTestOwner,
    loginAs,
    postLogin,
    rawSetCookie,
    sessionCookieFrom,
} from "../../test/helpers.js";
import { SESSION_COOKIE } from "./session-cookie.js";
import { createSession } from "./session-service.js";

const app = createApp();

beforeEach(async () => {
    await createTestOwner();
});

describe("POST /auth/login", () => {
    it("signs in, returns the user and sets an HttpOnly browser-session cookie", async () => {
        const res = await postLogin(app).expect(200);

        expect(res.body).toEqual({ user: { id: expect.any(String), email: OWNER.email } });
        const cookie = rawSetCookie(res.headers["set-cookie"]);
        expect(cookie).toMatch(/HttpOnly/);
        expect(cookie).toMatch(/SameSite=Lax/);
        expect(cookie).toMatch(/Path=\//);
        expect(cookie).not.toMatch(/Expires=/);
    });

    it("sets a persistent cookie when rememberMe is true", async () => {
        const res = await postLogin(app, { rememberMe: true }).expect(200);
        const expires = /Expires=([^;]+)/.exec(rawSetCookie(res.headers["set-cookie"]))?.[1];
        const days = (new Date(expires ?? 0).getTime() - Date.now()) / 86_400_000;
        expect(days).toBeGreaterThan(6.9);
    });

    it("normalizes the email before lookup", async () => {
        await postLogin(app, { email: "  OWNER@Deski.Test " }).expect(200);
    });

    it("returns the same 401 body for a wrong password and an unknown email", async () => {
        const wrongPassword = await postLogin(app, { password: "not the password" }).expect(401);
        const unknownEmail = await postLogin(app, { email: "nobody@deski.test" }).expect(401);

        expect(wrongPassword.body).toEqual({
            error: { code: "INVALID_CREDENTIALS", message: "Invalid email or password." },
        });
        expect(unknownEmail.body).toEqual(wrongPassword.body);
        expect(wrongPassword.headers["set-cookie"]).toBeUndefined();
    });

    it("rejects a malformed body with 400 and field errors", async () => {
        const res = await request(app)
            .post("/auth/login")
            .set("Origin", WEB_ORIGIN)
            .send({ email: "not-an-email", password: 42 })
            .expect(400);

        expect(res.body.error.code).toBe("VALIDATION_FAILED");
        expect(Object.keys(res.body.error.fields)).toEqual(
            expect.arrayContaining(["email", "password"]),
        );
    });

    it("rejects invalid JSON with 400 and an oversized body with 413", async () => {
        const invalid = await request(app)
            .post("/auth/login")
            .set("Origin", WEB_ORIGIN)
            .set("Content-Type", "application/json")
            .send("{not json")
            .expect(400);
        expect(invalid.body.error.code).toBe("INVALID_JSON");

        const huge = await request(app)
            .post("/auth/login")
            .set("Origin", WEB_ORIGIN)
            .send({ email: OWNER.email, password: "x".repeat(200_000) })
            .expect(413);
        expect(huge.body.error.code).toBe("PAYLOAD_TOO_LARGE");
    });

    it("revokes the session the browser already holds when signing in again", async () => {
        const first = await loginAs(app);
        const second = sessionCookieFrom(
            (await postLogin(app, { cookie: first }).expect(200)).headers["set-cookie"],
        );

        await request(app).get("/auth/me").set("Cookie", first).expect(401);
        await request(app)
            .get("/auth/me")
            .set("Cookie", second ?? "")
            .expect(200);
        expect(await prisma.session.count()).toBe(1);
    });
});

describe("GET /auth/me", () => {
    it("returns 401 without a cookie", async () => {
        const res = await request(app).get("/auth/me").expect(401);
        expect(res.body.error.code).toBe("UNAUTHENTICATED");
    });

    it("returns the user for a valid session", async () => {
        const cookie = await loginAs(app);
        const res = await request(app).get("/auth/me").set("Cookie", cookie).expect(200);
        expect(res.body).toEqual({ user: { id: expect.any(String), email: OWNER.email } });
    });

    it("rejects an expired session, deletes the row and clears the cookie", async () => {
        const user = await prisma.user.findUniqueOrThrow({ where: { email: OWNER.email } });
        const { token } = await createSession(user.id, new Date(Date.now() - 1000));

        const res = await request(app)
            .get("/auth/me")
            .set("Cookie", `${SESSION_COOKIE}=${token}`)
            .expect(401);

        expect(await prisma.session.count()).toBe(0);
        expect(rawSetCookie(res.headers["set-cookie"])).toMatch(/Expires=Thu, 01 Jan 1970/);
    });

    it("rejects a forged token", async () => {
        await request(app)
            .get("/auth/me")
            .set("Cookie", `${SESSION_COOKIE}=${"a".repeat(64)}`)
            .expect(401);
    });
});

describe("POST /auth/logout", () => {
    it("revokes the session so the old cookie no longer works", async () => {
        const cookie = await loginAs(app);
        await request(app)
            .post("/auth/logout")
            .set("Origin", WEB_ORIGIN)
            .set("Cookie", cookie)
            .expect(204);

        await request(app).get("/auth/me").set("Cookie", cookie).expect(401);
        expect(await prisma.session.count()).toBe(0);
    });

    it("succeeds without a session (idempotent) and clears the cookie", async () => {
        const res = await request(app).post("/auth/logout").set("Origin", WEB_ORIGIN).expect(204);
        expect(rawSetCookie(res.headers["set-cookie"])).toMatch(/Expires=Thu, 01 Jan 1970/);
    });
});

describe("origin check (CSRF)", () => {
    it.each([
        ["missing", undefined],
        ["foreign", "https://evil.example"],
        ["sibling subdomain", "http://evil.localhost:3000"],
        ["trailing slash", `${WEB_ORIGIN}/`],
    ])("rejects a POST with a %s Origin", async (_label, origin) => {
        const req = request(app).post("/auth/logout");
        const res = await (origin ? req.set("Origin", origin) : req).expect(403);
        expect(res.body.error.code).toBe("FORBIDDEN_ORIGIN");
    });

    it("does not require Origin on GET", async () => {
        await request(app).get("/auth/me").expect(401);
    });

    it("answers CORS preflight only for the web origin", async () => {
        const res = await request(app)
            .options("/auth/login")
            .set("Origin", WEB_ORIGIN)
            .set("Access-Control-Request-Method", "POST")
            .expect(204);
        expect(res.headers["access-control-allow-origin"]).toBe(WEB_ORIGIN);
        expect(res.headers["access-control-allow-credentials"]).toBe("true");
    });
});
