/**
 * Expected failures (ADR-007). Thrown from services and middleware, turned into
 * `{ error: { code, message, fields? } }` by the error handler. Anything that is
 * not an AppError is treated as a bug and returned as a generic 500.
 */
export type FieldErrors = Record<string, string>;

export class AppError extends Error {
    readonly status: number;
    readonly code: string;
    readonly fields: FieldErrors | undefined;

    constructor(status: number, code: string, message: string, fields?: FieldErrors) {
        super(message);
        this.name = "AppError";
        this.status = status;
        this.code = code;
        this.fields = fields;
    }
}

export const errors = {
    validation: (fields: FieldErrors) =>
        new AppError(400, "VALIDATION_FAILED", "The request is invalid.", fields),
    unauthenticated: () => new AppError(401, "UNAUTHENTICATED", "Authentication required."),
    invalidCredentials: () =>
        new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password."),
    forbiddenOrigin: () => new AppError(403, "FORBIDDEN_ORIGIN", "Request origin not allowed."),
    notFound: () => new AppError(404, "NOT_FOUND", "Resource not found."),
    conflict: (message: string) => new AppError(409, "CONFLICT", message),
    rateLimited: () =>
        new AppError(429, "RATE_LIMITED", "Too many attempts. Please try again later."),
};
