import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../app.js";
import { createTestOwner, postLogin, uniqueIp } from "../../test/helpers.js";
import { LOGIN_LIMIT_PER_EMAIL, LOGIN_LIMIT_PER_IP } from "./login-limiter.js";

beforeEach(async () => {
    await createTestOwner();
});

describe("login rate limiting", () => {
    it("blocks an IP after too many failed attempts", async () => {
        const app = createApp();
        const ip = uniqueIp();
        for (let i = 0; i < LOGIN_LIMIT_PER_IP; i++) {
            await postLogin(app, { ip, email: `user${i}@deski.test`, password: "wrong" }).expect(
                401,
            );
        }
        const res = await postLogin(app, { ip }).expect(429);
        expect(res.body.error.code).toBe("RATE_LIMITED");
    });

    it("blocks one account attacked from many IPs", async () => {
        const app = createApp();
        for (let i = 0; i < LOGIN_LIMIT_PER_EMAIL; i++) {
            await postLogin(app, { ip: uniqueIp(), password: "wrong" }).expect(401);
        }
        // Even the correct password is refused until the window passes.
        await postLogin(app, { ip: uniqueIp(), email: "OWNER@deski.test" }).expect(429);
    });

    it("never counts successful sign-ins", async () => {
        const app = createApp();
        const ip = uniqueIp();
        for (let i = 0; i < LOGIN_LIMIT_PER_IP + 2; i++) {
            await postLogin(app, { ip }).expect(200);
        }
    });
});
