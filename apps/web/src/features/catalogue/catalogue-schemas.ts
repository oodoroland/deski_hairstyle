import { z } from "zod";
import { PRODUCT_LOOKS } from "./product-looks";
import { parseQuantity } from "@/features/inventory/inventory-schemas";
import { parseNairaToKobo } from "@/lib/money";

export const COMPARE_AT_PRICE_MESSAGE = "Compare-at price must be higher than the price.";
export const MAX_FEATURES = 10;
export const MAX_TAGS = 20;
export const MAX_DESCRIPTION_TEXT = 1000;

export const PRODUCT_STATUSES = ["DRAFT", "PUBLISHED"] as const;
export type ProductStatus = (typeof PRODUCT_STATUSES)[number];

export const tagsResponseSchema = z.object({ items: z.array(z.string()) });

/** "draft" | "scheduled" | "published", as the owner thinks of it. */
export function listingState(product: { status: ProductStatus; publishAt: string | null }) {
    if (product.status === "DRAFT") return "draft" as const;
    if (product.publishAt && new Date(product.publishAt).getTime() > Date.now())
        return "scheduled" as const;
    return "published" as const;
}
const OPENING_STOCK_MESSAGE = "Enter a whole number from 0 to 10000.";

/**
 * Web-side catalogue shapes. The API owns the rules (apps/api catalogue-schemas.ts);
 * response schemas list only the fields the web reads. Update in the same PR as
 * any API shape change (ADR-008).
 */

const categoryRef = z.object({ id: z.string(), name: z.string() }).nullable();

export const categorySchema = z.object({
    id: z.string(),
    name: z.string(),
    productCount: z.number(),
});
export type Category = z.infer<typeof categorySchema>;

export const categoriesResponseSchema = z.object({ items: z.array(categorySchema) });
export const categoryResponseSchema = z.object({ category: categorySchema });

const optionSchema = z.object({ name: z.string(), value: z.string() });
export type VariantOption = z.infer<typeof optionSchema>;

export const variantSchema = z.object({
    id: z.string(),
    sku: z.string(),
    options: z.array(optionSchema),
    priceKobo: z.number(),
    compareAtPriceKobo: z.number().nullable(),
    costPriceKobo: z.number().nullable(),
    onHand: z.number(),
    isDefault: z.boolean(),
    isActive: z.boolean(),
});
export type Variant = z.infer<typeof variantSchema>;

/** One choice the product comes in, e.g. Length: 16", 20" (ADR-021). */
const optionDefinitionSchema = z.object({ name: z.string(), values: z.array(z.string()) });
export type OptionDefinition = z.infer<typeof optionDefinitionSchema>;

export const productSchema = z.object({
    id: z.string(),
    name: z.string(),
    /** Sanitised HTML from the API. */
    description: z.string(),
    features: z.array(z.string()),
    tags: z.array(z.string()),
    looks: z.array(z.enum(PRODUCT_LOOKS)).default([]),
    status: z.enum(PRODUCT_STATUSES),
    publishAt: z.string().nullable(),
    /** [] = a single version. */
    options: z.array(optionDefinitionSchema),
    category: categoryRef,
    variants: z.array(variantSchema),
});
export type Product = z.infer<typeof productSchema>;

export const productResponseSchema = z.object({ product: productSchema });
export const variantResponseSchema = z.object({ variant: variantSchema });

export const STOCK_STATUSES = ["in", "low", "out"] as const;
export type StockStatus = (typeof STOCK_STATUSES)[number];

export const productListResponseSchema = z.object({
    items: z.array(
        z.object({
            id: z.string(),
            name: z.string(),
            updatedAt: z.string(),
            status: z.enum(PRODUCT_STATUSES),
            publishAt: z.string().nullable(),
            category: categoryRef,
            sku: z.string().nullable(),
            priceKobo: z.number().nullable(),
            compareAtPriceKobo: z.number().nullable(),
            variantCount: z.number(),
            onHand: z.number(),
            stockStatus: z.enum(STOCK_STATUSES),
            /** The cover's small thumbnail; null without media (or while uploads are off). */
            coverThumbUrl: z.string().nullable(),
        }),
    ),
    page: z.number(),
    limit: z.number(),
    total: z.number(),
});
export type ProductList = z.infer<typeof productListResponseSchema>;
export type ProductListItem = ProductList["items"][number];

export const productSummaryResponseSchema = z.object({
    total: z.number(),
    inStock: z.number(),
    lowStock: z.number(),
    outOfStock: z.number(),
    lowStockThreshold: z.number(),
});

const PRICE_FORMAT_MESSAGE = "Enter a price like 25000 or 25000.50.";

function toKobo(value: string, ctx: z.RefinementCtx): number {
    const kobo = parseNairaToKobo(value);
    if (kobo === null || kobo <= 0) {
        ctx.addIssue({ code: "custom", message: PRICE_FORMAT_MESSAGE });
        return z.NEVER;
    }
    return kobo;
}

/** Naira as typed, converted to kobo. */
const nairaField = z.string().trim().min(1, "Price is required.").transform(toKobo);
/** Same, but blank becomes null. */
const optionalNairaField = z
    .string()
    .trim()
    .transform((value, ctx) => (value === "" ? null : toKobo(value, ctx)));

/** Form values are strings as typed; the schema turns them into the API payload. */
export const variantFormSchema = z
    .object({
        price: nairaField,
        compareAtPrice: optionalNairaField,
        costPrice: optionalNairaField,
        sku: z.string().trim(),
        /** Only used when creating a variant; blank means 0. */
        openingStock: z
            .string()
            .trim()
            .transform((value, ctx) => {
                if (value === "") return 0;
                const quantity = parseQuantity(value, { allowZero: true });
                if (quantity === null) {
                    ctx.addIssue({ code: "custom", message: OPENING_STOCK_MESSAGE });
                    return z.NEVER;
                }
                return quantity;
            }),
        options: z
            .array(z.object({ name: z.string().trim(), value: z.string().trim() }))
            .transform((rows) => rows.filter((row) => row.name || row.value))
            .refine((rows) => rows.every((row) => row.name && row.value), {
                message: "Each option needs a name and a value.",
            }),
    })
    .refine((v) => v.compareAtPrice === null || v.compareAtPrice > v.price, {
        path: ["compareAtPrice"],
        message: COMPARE_AT_PRICE_MESSAGE,
    });
export type VariantFormValues = z.input<typeof variantFormSchema>;

/**
 * Blank SKU is left out: the API generates one on create and keeps the current
 * one on edit. Opening stock is added separately, only when creating.
 */
export function toVariantPayload(values: z.output<typeof variantFormSchema>) {
    return {
        priceKobo: values.price,
        compareAtPriceKobo: values.compareAtPrice,
        costPriceKobo: values.costPrice,
        ...(values.sku ? { sku: values.sku } : {}),
        options: values.options,
    };
}

/** "Length: 16 inch · Colour: Black", or "Standard" when a variant has no options. */
export function variantLabel(options: VariantOption[]): string {
    return options.length ? options.map((o) => `${o.name}: ${o.value}`).join(" · ") : "Standard";
}
