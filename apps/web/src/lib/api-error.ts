/** Status used when no HTTP response was received (offline, DNS, CORS, timeout). */
export const NO_RESPONSE_STATUS = 0;

export type ApiErrorCode =
    "NETWORK_ERROR" | "TIMEOUT" | "HTTP_ERROR" | "INVALID_RESPONSE" | (string & {});

export class ApiError extends Error {
    readonly status: number;
    readonly code: ApiErrorCode;

    constructor(status: number, code: ApiErrorCode, message: string) {
        super(message);
        this.name = "ApiError";
        this.status = status;
        this.code = code;
    }

    get isUnauthorized() {
        return this.status === 401;
    }
}

/**
 * Accepts both the current API shape `{ error: "message" }` and the
 * ADR-007 shape `{ error: { code, message } }`.
 */
export function parseErrorBody(body: unknown): { code: string; message: string } | null {
    if (typeof body !== "object" || body === null || !("error" in body)) return null;

    const { error } = body;
    if (typeof error === "string") return { code: "HTTP_ERROR", message: error };

    if (
        typeof error === "object" &&
        error !== null &&
        "message" in error &&
        typeof error.message === "string"
    ) {
        const code = "code" in error && typeof error.code === "string" ? error.code : "HTTP_ERROR";
        return { code, message: error.message };
    }

    return null;
}
