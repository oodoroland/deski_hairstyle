import { z } from "zod";

/** One shop-wide threshold: active variants at or below it are "low stock". */
export const LOW_STOCK_THRESHOLD = 3;
/** Far above any real delivery; stops typos like 10000 instead of 10 being one click away. */
export const MAX_STOCK_CHANGE = 10_000;

const quantity = z
    .number()
    .int("Must be a whole number.")
    .positive("Must be at least 1.")
    .max(MAX_STOCK_CHANGE, `At most ${MAX_STOCK_CHANGE}.`);

const note = z.string().trim().max(200, "At most 200 characters.");

export const restockSchema = z.strictObject({ quantity, note: note.default("") });
export type RestockInput = z.infer<typeof restockSchema>;

/** Corrections must say why (damaged, recount, gift…): the history is the audit trail. */
export const adjustSchema = z.strictObject({
    delta: z
        .number()
        .int("Must be a whole number.")
        .refine((value) => value !== 0, "Must not be zero.")
        .refine((value) => Math.abs(value) <= MAX_STOCK_CHANGE, `At most ${MAX_STOCK_CHANGE}.`),
    note: note.min(1, "Say why the stock changed."),
});
export type AdjustInput = z.infer<typeof adjustSchema>;

/** Optional stock when a variant is created; recorded as its first restock. */
export const openingStockSchema = z
    .number()
    .int("Must be a whole number.")
    .min(0, "Must not be negative.")
    .max(MAX_STOCK_CHANGE, `At most ${MAX_STOCK_CHANGE}.`)
    .default(0);

export const stockListQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(50),
    q: z.string().trim().max(120).default(""),
    low: z
        .enum(["true", "false"])
        .default("false")
        .transform((value) => value === "true"),
});
export type StockListQuery = z.infer<typeof stockListQuerySchema>;

export const movementListQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(50),
});
export type MovementListQuery = z.infer<typeof movementListQuerySchema>;
