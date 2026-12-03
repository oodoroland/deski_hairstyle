/** Status used when no HTTP response was received (offline, DNS, CORS, timeout). */
export const NO_RESPONSE_STATUS = 0;

export type ApiErrorCode =
    "NETWORK_ERROR" | "TIMEOUT" | "HTTP_ERROR" | "INVALID_RESPONSE" | (string & {});

export class ApiError extends Error {
    readonly status: number;
    readonly code: ApiErrorCode;
    /** Per-field messages from a 400 VALIDATION_FAILED, keyed by API field path. */
    readonly fields: Record<string, string>;

    constructor(
        status: number,
        code: ApiErrorCode,
        message: string,
        fields: Record<string, string> = {},
    ) {
        super(message);
        this.name = "ApiError";
        this.status = status;
        this.code = code;
        this.fields = fields;
    }

    get isUnauthorized() {
        return this.status === 401;
    }
}

/**
 * Accepts both the current API shape `{ error: "message" }` and the
 * ADR-007 shape `{ error: { code, message } }`.
 */
type ParsedError = { code: string; message: string; fields: Record<string, string> };

function stringFields(value: unknown): Record<string, string> {
    if (typeof value !== "object" || value === null) return {};
    return Object.fromEntries(
        Object.entries(value).filter(
            (entry): entry is [string, string] => typeof entry[1] === "string",
        ),
    );
}

export function parseErrorBody(body: unknown): ParsedError | null {
    if (typeof body !== "object" || body === null || !("error" in body)) return null;

    const { error } = body;
    if (typeof error === "string") return { code: "HTTP_ERROR", message: error, fields: {} };

    if (
        typeof error === "object" &&
        error !== null &&
        "message" in error &&
        typeof error.message === "string"
    ) {
        const code = "code" in error && typeof error.code === "string" ? error.code : "HTTP_ERROR";
        const fields = "fields" in error ? stringFields(error.fields) : {};
        return { code, message: error.message, fields };
    }

    return null;
}

/** A message safe to show the user for any thrown value. */
export function errorMessage(error: unknown): string {
    if (error instanceof ApiError) return error.message;
    // Upload refusals (lib/cloudinary-upload.ts) are written for the owner too.
    if (error instanceof Error && error.name === "UploadError") return error.message;
    return "Something went wrong. Please try again.";
}
