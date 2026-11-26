import request from "supertest";
import { describe, it } from "vitest";
import { createApp } from "../../app.js";

describe("health", () => {
    it("live always answers 200", async () => {
        const app = createApp({ checkDatabase: () => Promise.reject(new Error("db down")) });
        await request(app).get("/health/live").expect(200, { status: "ok" });
    });

    it("ready answers 200 when the database responds", async () => {
        await request(createApp()).get("/health/ready").expect(200, { status: "ok" });
    });

    it("ready answers 503 when the database is unreachable", async () => {
        const app = createApp({ checkDatabase: () => Promise.reject(new Error("db down")) });
        await request(app).get("/health/ready").expect(503, { status: "unavailable" });
    });
});
