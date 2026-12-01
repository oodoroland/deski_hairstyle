"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/components/ui/toast";
import { stockChanged } from "@/features/catalogue/catalogue-messages";
import { catalogueKeys } from "@/features/catalogue/catalogue-queries";
import { adjust, listMovements, listStock, restock, type StockFilters } from "./inventory-api";
import { inventoryKeys } from "./inventory-keys";

export { inventoryKeys };

/** Keeps the previous page on screen while the next filters load. */
export function useStock(filters: StockFilters) {
    return useQuery({
        queryKey: inventoryKeys.stock(filters),
        queryFn: ({ signal }) => listStock(filters, signal),
        placeholderData: keepPreviousData,
    });
}

/** Items matching a search, for picking what to sell. Nothing is fetched until something is typed. */
export function useStockSearch(q: string) {
    const filters = { page: 1, q, lowOnly: false };
    return useQuery({
        queryKey: inventoryKeys.stock(filters),
        queryFn: ({ signal }) => listStock(filters, signal),
        enabled: q.length > 0,
        placeholderData: keepPreviousData,
    });
}

export function useMovements(variantId: string) {
    return useQuery({
        queryKey: inventoryKeys.movements(variantId),
        queryFn: ({ signal }) => listMovements(variantId, signal),
    });
}

type StockChange = { variantId: string; quantity: number; note: string };

/** Stock changes also move product totals, statuses and the summary cards. */
function useStockMutation(
    kind: "restock" | "adjust",
    change: (variantId: string, amount: number, note: string) => Promise<{ onHand: number }>,
) {
    const queryClient = useQueryClient();
    const toast = useToast();
    return useMutation({
        mutationFn: ({ variantId, quantity, note }: StockChange) =>
            change(variantId, quantity, note),
        onSuccess: ({ onHand }) => {
            const { title, description } = stockChanged(kind, onHand);
            toast.success(title, description);
            return Promise.all([
                queryClient.invalidateQueries({ queryKey: inventoryKeys.all }),
                queryClient.invalidateQueries({ queryKey: catalogueKeys.products() }),
            ]);
        },
    });
}

export const useRestock = () => useStockMutation("restock", restock);
/** `quantity` is the signed change: negative removes stock. */
export const useAdjust = () => useStockMutation("adjust", adjust);
