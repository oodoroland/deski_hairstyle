import { randomUUID } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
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

/** One log line per request, tagged with a request ID that is echoed to the client. */
export const requestLogger = pinoHttp({
    logger,
    genReqId: requestId,
    customLogLevel: (_req, res, error) => {
        if (error || res.statusCode >= 500) return "error";
        if (res.statusCode >= 400) return "warn";
        return "info";
    },
    // Health probes every few seconds would drown real traffic.
    autoLogging: { ignore: (req) => req.url?.startsWith("/health") ?? false },
});
