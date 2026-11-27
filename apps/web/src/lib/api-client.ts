import type { z } from "zod";
import { ApiError, NO_RESPONSE_STATUS, parseErrorBody } from "./api-error";
import { env } from "./env";

const REQUEST_TIMEOUT_MS = 15_000;

type RequestOptions = Omit<RequestInit, "body"> & { json?: unknown };

/**
 * Single entry point for calls to the Deski API. Always sends the session
 * cookie and converts every failure into an `ApiError`.
 *
 * Response bodies are only returned when a `schema` is given, and only after
 * they pass it. The web never trusts an unchecked API shape, so a breaking
 * API change fails loudly here (INVALID_RESPONSE) instead of rendering
 * `undefined` somewhere in the UI. Describe only the fields the web reads.
 */
export function apiRequest<S extends z.ZodType>(
    path: string,
    options: RequestOptions & { schema: S },
): Promise<z.infer<S>>;
export function apiRequest(path: string, options?: RequestOptions): Promise<void>;
export async function apiRequest(
    path: string,
    options: RequestOptions & { schema?: z.ZodType } = {},
): Promise<unknown> {
    const { json, schema, headers, signal, ...init } = options;
    const response = await send(path, init, json, headers, signal);
    const body: unknown = response.status === 204 ? null : await response.json().catch(() => null);

    if (!response.ok) {
        const parsed = parseErrorBody(body);
        throw new ApiError(
            response.status,
            parsed?.code ?? "HTTP_ERROR",
            parsed?.message ?? `Request failed with status ${response.status}.`,
            parsed?.fields,
        );
    }

    if (!schema) return undefined;

    const result = schema.safeParse(body);
    if (!result.success) {
        // Field paths only: never log response values, they may hold personal data.
        const paths = result.error.issues.map((issue) => issue.path.join(".") || "(root)");
        console.error(`Unexpected response shape from ${path}:`, paths);
        throw new ApiError(
            response.status,
            "INVALID_RESPONSE",
            "The server sent an unexpected response.",
        );
    }
    return result.data;
}

async function send(
    path: string,
    init: RequestInit,
    json: unknown,
    headers: HeadersInit | undefined,
    signal: AbortSignal | null | undefined,
): Promise<Response> {
    const timeoutSignal = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
    try {
        return await fetch(`${env.NEXT_PUBLIC_API_URL}${path}`, {
            ...init,
            credentials: "include",
            signal: signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal,
            headers: {
                Accept: "application/json",
                ...(json !== undefined ? { "Content-Type": "application/json" } : {}),
                ...headers,
            },
            ...(json !== undefined ? { body: JSON.stringify(json) } : {}),
        });
    } catch (error) {
        if (error instanceof DOMException && error.name === "TimeoutError") {
            throw new ApiError(NO_RESPONSE_STATUS, "TIMEOUT", "The request timed out.");
        }
        if (error instanceof DOMException && error.name === "AbortError") {
            throw error; // Caller cancelled; not an API failure.
        }
        throw new ApiError(NO_RESPONSE_STATUS, "NETWORK_ERROR", "Unable to reach the server.");
    }
}
