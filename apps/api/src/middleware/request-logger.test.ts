import type { IncomingMessage, ServerResponse } from "node:http";
import { describe, expect, it } from "vitest";
import { requestLogLevel, serializeRequest, serializeResponse } from "./request-logger.js";

const req = (url: string) => ({ url }) as IncomingMessage;
const res = (statusCode: number) => ({ statusCode }) as ServerResponse;

describe("request logger", () => {
    it("keeps id, method, url and client ip, never headers", () => {
        const raw = { ip: "203.0.113.7", headers: { cookie: "secret", "user-agent": "x" } };
        const line = serializeRequest({
            id: "r1",
            method: "GET",
            url: "/admin/products?page=2",
            raw: raw as unknown as IncomingMessage,
        });
        expect(line).toEqual({
            id: "r1",
            method: "GET",
            url: "/admin/products?page=2",
            ip: "203.0.113.7",
        });
        expect(serializeResponse({ statusCode: 200 })).toEqual({ statusCode: 200 });
    });

    it("warns only on failed sign-ins, rate limits and errors", () => {
        expect(requestLogLevel(req("/auth/me"), res(401))).toBe("info");
        expect(requestLogLevel(req("/admin/products/x"), res(404))).toBe("info");
        expect(requestLogLevel(req("/auth/login"), res(401))).toBe("warn");
        expect(requestLogLevel(req("/auth/login"), res(429))).toBe("warn");
        expect(requestLogLevel(req("/admin/products"), res(500))).toBe("error");
        expect(requestLogLevel(req("/x"), res(200), new Error("boom"))).toBe("error");
    });
});
