import { z } from "zod";

/**
 * Web-side inventory shapes. The API owns the rules (apps/api inventory-schemas.ts).
 * Update in the same PR as any API shape change (ADR-008).
 */

/** Mirrors the API cap for early feedback. */
export const MAX_STOCK_CHANGE = 10_000;

const optionSchema = z.object({ name: z.string(), value: z.string() });

export const stockListResponseSchema = z.object({
    items: z.array(
        z.object({
            variantId: z.string(),
            productId: z.string(),
            productName: z.string(),
            sku: z.string(),
            options: z.array(optionSchema),
            priceKobo: z.number(),
            onHand: z.number(),
            /** Held by pending orders; available = onHand - reserved. */
            reserved: z.number(),
            available: z.number(),
            isActive: z.boolean(),
            isLow: z.boolean(),
        }),
    ),
    page: z.number(),
    limit: z.number(),
    total: z.number(),
    lowStockThreshold: z.number(),
});
export type StockList = z.infer<typeof stockListResponseSchema>;
export type StockItem = StockList["items"][number];

export const movementSchema = z.object({
    id: z.string(),
    delta: z.number(),
    reason: z.string(),
    note: z.string(),
    onHandAfter: z.number(),
    createdAt: z.string(),
});
export type Movement = z.infer<typeof movementSchema>;

export const movementListResponseSchema = z.object({
    items: z.array(movementSchema),
    total: z.number(),
});

export const stockChangeResponseSchema = z.object({ onHand: z.number() });

/** Whole units as typed, as a number, or null when not a whole number in range. */
export function parseQuantity(input: string, { allowZero = false } = {}): number | null {
    const value = input.trim();
    if (!/^\d+$/.test(value)) return null;
    const quantity = Number(value);
    if (quantity > MAX_STOCK_CHANGE || (!allowZero && quantity === 0)) return null;
    return quantity;
}

export const QUANTITY_MESSAGE = `Enter a whole number from 1 to ${MAX_STOCK_CHANGE}.`;
