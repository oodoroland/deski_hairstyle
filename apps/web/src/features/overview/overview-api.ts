"use client";

import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { apiRequest } from "@/lib/api-client";
import { orderKeys } from "@/features/orders/order-queries";
import { orderRowSchema } from "@/features/orders/order-schemas";
import { stockListResponseSchema } from "@/features/inventory/inventory-schemas";

/**
 * Web-side overview shape. The API owns it (apps/api overview-service.ts).
 * Update in the same PR as any API shape change (ADR-008).
 */
const overviewSchema = z.object({
    /** Orders recorded today (Lagos time), cancelled ones left out. */
    today: z.object({ orderCount: z.number(), salesKobo: z.number() }),
    month: z.object({ orderCount: z.number(), salesKobo: z.number() }),
    /** What non-cancelled orders still have to pay. */
    owed: z.object({ orderCount: z.number(), amountKobo: z.number() }),
    pendingTransfers: z.object({ count: z.number(), amountKobo: z.number() }),
    pendingOrders: z.number(),
    recentOrders: z.array(orderRowSchema),
    lowStock: z.object({
        items: stockListResponseSchema.shape.items,
        total: z.number(),
        threshold: z.number(),
    }),
});
export type Overview = z.infer<typeof overviewSchema>;

/** Under the orders key, so recording an order or a payment refreshes it. */
const overviewKey = [...orderKeys.all, "overview"] as const;

export function useOverview() {
    return useQuery({
        queryKey: overviewKey,
        queryFn: ({ signal }) => apiRequest("/admin/overview", { schema: overviewSchema, signal }),
    });
}
