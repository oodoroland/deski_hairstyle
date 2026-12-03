import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../app.js";
import { AppError } from "../lib/errors.js";
import { requestLogger } from "./request-logger.js";
import { errorHandler } from "./error-handler.js";

function appThrowing(error: unknown) {
    const app = express();
    app.use(requestLogger);
    app.get("/boom", () => {
        throw error;
    });
    app.use(errorHandler);
    return app;
}

describe("error handler", () => {
    it("returns a generic 500 with no stack or internal message", async () => {
        const res = await request(appThrowing(new Error("password=hunter2 at db.ts:42")))
            .get("/boom")
            .expect(500);
        expect(res.body).toEqual({ error: { code: "INTERNAL", message: "Something went wrong." } });
        expect(res.text).not.toContain("hunter2");
        expect(res.text).not.toContain("db.ts");
    });

    it("keeps status, code and fields of an AppError", async () => {
        const res = await request(
            appThrowing(new AppError(409, "CONFLICT", "Taken", { slug: "in use" })),
        )
            .get("/boom")
            .expect(409);
        expect(res.body).toEqual({
            error: { code: "CONFLICT", message: "Taken", fields: { slug: "in use" } },
        });
    });

    it("makes every error answer uncacheable, even after a route marked it public", async () => {
        const app = express();
        app.use(requestLogger);
        app.get("/boom", (_req, res) => {
            res.set("Cache-Control", "public, max-age=60");
            throw new Error("database down");
        });
        app.get("/gone", (_req, res) => {
            res.set("Cache-Control", "public, max-age=60");
            throw new AppError(404, "NOT_FOUND", "Not found.");
        });
        app.use(errorHandler);

        const failed = await request(app).get("/boom").expect(500);
        expect(failed.headers["cache-control"]).toBe("no-store");
        const missing = await request(app).get("/gone").expect(404);
        expect(missing.headers["cache-control"]).toBe("no-store");
    });

    it("returns 404 JSON for unknown routes", async () => {
        const res = await request(createApp()).get("/nope").expect(404);
        expect(res.body.error.code).toBe("NOT_FOUND");
    });

    it("echoes a safe request ID and replaces an unsafe one", async () => {
        const app = createApp();
        const safe = await request(app).get("/health/live").set("X-Request-Id", "abc-12345678");
        expect(safe.headers["x-request-id"]).toBe("abc-12345678");

        const unsafe = await request(app).get("/health/live").set("X-Request-Id", "<script>");
        expect(unsafe.headers["x-request-id"]).toMatch(/^[0-9a-f-]{36}$/);
    });

    it("sets security headers and hides the framework", async () => {
        const res = await request(createApp()).get("/health/live");
        expect(res.headers["x-content-type-options"]).toBe("nosniff");
        expect(res.headers["x-powered-by"]).toBeUndefined();
    });
});
