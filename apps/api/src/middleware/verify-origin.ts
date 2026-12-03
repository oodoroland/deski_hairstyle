import type { RequestHandler } from "express";
import { errors } from "../lib/errors.js";
import { env } from "../lib/env.js";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * CSRF defence (ADR-004). Every state-changing request must carry an Origin
 * header equal to one of the web app's origins (exact match). A missing Origin is rejected: browsers
 * always send it on mutations, and non-browser clients have no business here
 * (owner provisioning is CLI-only). Webhooks must be mounted before this.
 */
export function verifyOrigin(allowedOrigins: string[]): RequestHandler {
    return (req, _res, next) => {
        if (SAFE_METHODS.has(req.method)) return next();

        const origin = req.get("Origin");

        // Allow non-browser clients during development.
        if (env.NODE_ENV === "development" && !origin) {
            return next();
        }

        if (!origin || !allowedOrigins.includes(origin)) return next(errors.forbiddenOrigin());
        next();
    };
}
