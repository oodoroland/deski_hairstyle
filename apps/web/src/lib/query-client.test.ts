import { describe, expect, it, vi } from "vitest";
import { ApiError } from "./api-error";
import { createQueryClient, shouldRetry } from "./query-client";

describe("query client", () => {
    it("retries only network failures and 5xx, at most twice", () => {
        const offline = new ApiError(0, "NETWORK_ERROR", "offline");
        expect(shouldRetry(0, offline)).toBe(true);
        expect(shouldRetry(1, new ApiError(503, "HTTP_ERROR", "down"))).toBe(true);
        expect(shouldRetry(2, offline)).toBe(false);
        expect(shouldRetry(0, new ApiError(404, "NOT_FOUND", "gone"))).toBe(false);
        expect(shouldRetry(0, new ApiError(200, "INVALID_RESPONSE", "shape"))).toBe(false);
        expect(shouldRetry(0, new Error("bug"))).toBe(false);
    });

    it("reports a 401 from a query or a mutation", async () => {
        const onUnauthorized = vi.fn();
        const client = createQueryClient(onUnauthorized);
        const unauthorized = new ApiError(401, "UNAUTHENTICATED", "Authentication required.");

        await client
            .fetchQuery({ queryKey: ["x"], queryFn: () => Promise.reject(unauthorized) })
            .catch(() => {});
        await client
            .getMutationCache()
            .build(client, { mutationFn: () => Promise.reject(unauthorized) })
            .execute(undefined)
            .catch(() => {});
        expect(onUnauthorized).toHaveBeenCalledTimes(2);
    });
});
