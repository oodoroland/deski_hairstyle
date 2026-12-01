import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { ApiError } from "./api-error";

const MAX_RETRIES = 2;

/**
 * Retry only what can succeed on a second try: no response (offline, timeout)
 * or a 5xx. Never 4xx (the request itself is wrong) or a bad response shape.
 */
export function shouldRetry(failureCount: number, error: unknown): boolean {
    if (failureCount >= MAX_RETRIES || !(error instanceof ApiError)) return false;
    if (error.code === "INVALID_RESPONSE") return false;
    return error.status === 0 || error.status >= 500;
}

/**
 * One cache per dashboard session. Data is fresh for 30 s, refreshed
 * in the background after that and when the tab regains focus. A 401 anywhere
 * means the session ended: `onUnauthorized` sends the user to sign in.
 */
export function createQueryClient(onUnauthorized: () => void): QueryClient {
    const handleError = (error: unknown) => {
        if (error instanceof ApiError && error.isUnauthorized) onUnauthorized();
    };
    return new QueryClient({
        queryCache: new QueryCache({ onError: handleError }),
        mutationCache: new MutationCache({ onError: handleError }),
        defaultOptions: {
            queries: { staleTime: 30_000, retry: shouldRetry, refetchOnWindowFocus: true },
            mutations: { retry: false },
        },
    });
}
