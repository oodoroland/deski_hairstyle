import { randomUUID } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { Request } from "express";
import { pinoHttp } from "pino-http";
import { logger } from "../lib/logger.js";

/** Accept a caller's request ID only if it is short and harmless to echo back. */
const SAFE_REQUEST_ID = /^[A-Za-z0-9._-]{8,64}$/;

function requestId(req: IncomingMessage, res: ServerResponse): string {
    const incoming = req.headers["x-request-id"];
    const id =
        typeof incoming === "string" && SAFE_REQUEST_ID.test(incoming) ? incoming : randomUUID();
    res.setHeader("X-Request-Id", id);
    return id;
}

type SerializedRequest = { id: unknown; method: string; url: string; raw: IncomingMessage };

/**
 * Only what an investigation needs. No headers: they are large, mostly static,
 * and carry personal data (user agent, referer). `ip` is Express's `req.ip`,
 * which honours TRUST_PROXY, so behind Nginx it is the client, not the proxy.
 */
export function serializeRequest(req: SerializedRequest) {
    return { id: req.id, method: req.method, url: req.url, ip: (req.raw as Request).ip };
}

export function serializeResponse(res: { statusCode: number }) {
    return { statusCode: res.statusCode };
}

/**
 * Warn only on what may need attention: failed sign-ins and rate limits.
 * Other 4xx are normal client outcomes (e.g. 401 from /auth/me when signed out).
 */
export function requestLogLevel(req: IncomingMessage, res: ServerResponse, error?: Error) {
    if (error || res.statusCode >= 500) return "error";
    if (res.statusCode === 429) return "warn";
    if (res.statusCode === 401 && req.url?.startsWith("/auth/login")) return "warn";
    return "info";
}

/** One log line per request, tagged with a request ID that is echoed to the client. */
export const requestLogger = pinoHttp({
    logger,
    genReqId: requestId,
    customLogLevel: requestLogLevel,
    serializers: { req: serializeRequest, res: serializeResponse },
    // Health probes every few seconds would drown real traffic.
    autoLogging: { ignore: (req) => req.url?.startsWith("/health") ?? false },
});
