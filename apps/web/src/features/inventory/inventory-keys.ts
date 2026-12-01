import type { StockFilters } from "./inventory-api";

/** Separate from the hooks so the catalogue can invalidate stock without a cycle. */
export const inventoryKeys = {
    all: ["inventory"] as const,
    stock: (filters: StockFilters) => [...inventoryKeys.all, "stock", filters] as const,
    movements: (variantId: string) => [...inventoryKeys.all, "movements", variantId] as const,
};
