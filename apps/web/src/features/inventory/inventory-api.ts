import { apiRequest } from "@/lib/api-client";
import {
    movementListResponseSchema,
    stockChangeResponseSchema,
    stockListResponseSchema,
} from "./inventory-schemas";

const optionalSignal = (signal?: AbortSignal) => (signal ? { signal } : {});

export type StockFilters = { page: number; q: string; lowOnly: boolean };

export function listStock({ page, q, lowOnly }: StockFilters, signal?: AbortSignal) {
    const params = new URLSearchParams({ page: String(page), limit: "50" });
    if (q) params.set("q", q);
    if (lowOnly) params.set("low", "true");
    return apiRequest(`/admin/inventory?${params}`, {
        schema: stockListResponseSchema,
        ...optionalSignal(signal),
    });
}

/** Latest 50 changes, newest first. */
export function listMovements(variantId: string, signal?: AbortSignal) {
    return apiRequest(`/admin/inventory/${variantId}/movements?limit=50`, {
        schema: movementListResponseSchema,
        ...optionalSignal(signal),
    });
}

export function restock(variantId: string, quantity: number, note: string) {
    return apiRequest(`/admin/inventory/${variantId}/restock`, {
        method: "POST",
        json: { quantity, note },
        schema: stockChangeResponseSchema,
    });
}

export function adjust(variantId: string, delta: number, note: string) {
    return apiRequest(`/admin/inventory/${variantId}/adjust`, {
        method: "POST",
        json: { delta, note },
        schema: stockChangeResponseSchema,
    });
}
