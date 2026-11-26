import { pino } from "pino";
import { env } from "./env.js";

/**
 * JSON logger (ADR-009). Secrets and personal data are redacted at the
 * source so no transport or log store ever receives them.
 */
export const logger = pino({
    level: env.LOG_LEVEL,
    base: { service: "deski-api" },
    redact: {
        paths: [
            "req.headers.cookie",
            "req.headers.authorization",
            'res.headers["set-cookie"]',
            "*.password",
            "*.passwordHash",
            "*.token",
            "*.tokenHash",
        ],
        censor: "[redacted]",
    },
});
