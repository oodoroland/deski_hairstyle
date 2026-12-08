import type { ErrorRequestHandler, RequestHandler } from "express";
import { AppError, errors } from "../lib/errors.js";

type BodyParserError = Error & { type?: string; status?: number };

function fromBodyParser(error: BodyParserError): AppError | null {
    switch (error.type) {
        case "entity.parse.failed":
            return new AppError(400, "INVALID_JSON", "Request body is not valid JSON.");
        case "entity.too.large":
            return new AppError(413, "PAYLOAD_TOO_LARGE", "Request body is too large.");
        case "encoding.unsupported":
        case "charset.unsupported":
            return new AppError(415, "UNSUPPORTED_ENCODING", "Request encoding is not supported.");
        default:
            return null;
    }
}

export const notFoundHandler: RequestHandler = (_req, _res, next) => next(errors.notFound());

/**
 * Single exit point for errors (ADR-007). Expected errors keep their status and
 * code; anything else is logged in full and returned as a generic 500 so no
 * stack trace, SQL or internal message ever reaches the client. No error
 * answer is cacheable.
 */
export const errorHandler: ErrorRequestHandler = (error: unknown, req, res, next) => {
    if (res.headersSent) return next(error);
    // A route may have marked its answer cacheable before failing (the public
    // shop does); an error must never be kept and shown to other visitors.
    res.set("Cache-Control", "no-store");

    const known = error instanceof AppError ? error : fromBodyParser(error as BodyParserError);

    if (!known) {
        req.log.error({ err: error }, "unhandled error");
        res.status(500).json({ error: { code: "INTERNAL", message: "Something went wrong." } });
        return;
    }

    res.status(known.status).json({
        error: {
            code: known.code,
            message: known.message,
            ...(known.fields ? { fields: known.fields } : {}),
        },
    });
};
