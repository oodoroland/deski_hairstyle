import { z } from "zod";
import { parseNairaToKobo } from "@/lib/money";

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
    isDefault: z.boolean(),
    isActive: z.boolean(),
});
export type Variant = z.infer<typeof variantSchema>;

export const productSchema = z.object({
    id: z.string(),
    name: z.string(),
    description: z.string(),
    category: categoryRef,
    variants: z.array(variantSchema),
});
export type Product = z.infer<typeof productSchema>;

export const productResponseSchema = z.object({ product: productSchema });
export const variantResponseSchema = z.object({ variant: variantSchema });

export const productListResponseSchema = z.object({
    items: z.array(
        z.object({
            id: z.string(),
            name: z.string(),
            category: categoryRef,
            variantCount: z.number(),
            minPriceKobo: z.number().nullable(),
            maxPriceKobo: z.number().nullable(),
        }),
    ),
    page: z.number(),
    limit: z.number(),
    total: z.number(),
});
export type ProductList = z.infer<typeof productListResponseSchema>;

const PRICE_FORMAT_MESSAGE = "Enter a price like 25000 or 25000.50.";

function toKobo(value: string, ctx: z.RefinementCtx): number {
    const kobo = parseNairaToKobo(value);
    if (kobo === null || kobo <= 0) {
        ctx.addIssue({ code: "custom", message: PRICE_FORMAT_MESSAGE });
        return z.NEVER;
    }
    return kobo;
}

/** Naira as typed → kobo. */
const nairaField = z.string().trim().min(1, "Price is required.").transform(toKobo);
/** Same, but blank → null. */
const optionalNairaField = z
    .string()
    .trim()
    .transform((value, ctx) => (value === "" ? null : toKobo(value, ctx)));

/** Form values are strings as typed; the schema turns them into the API payload. */
export const variantFormSchema = z
    .object({
        price: nairaField,
        oldPrice: optionalNairaField,
        sku: z.string().trim(),
        options: z
            .array(z.object({ name: z.string().trim(), value: z.string().trim() }))
            .transform((rows) => rows.filter((row) => row.name || row.value))
            .refine((rows) => rows.every((row) => row.name && row.value), {
                message: "Each option needs a name and a value.",
            }),
    })
    .refine((v) => v.oldPrice === null || v.oldPrice > v.price, {
        path: ["oldPrice"],
        message: "Old price must be higher than the price.",
    });
export type VariantFormValues = z.input<typeof variantFormSchema>;

/** Blank SKU is left out: the API generates one on create and keeps the current one on edit. */
export function toVariantPayload(values: z.output<typeof variantFormSchema>) {
    return {
        priceKobo: values.price,
        compareAtPriceKobo: values.oldPrice,
        ...(values.sku ? { sku: values.sku } : {}),
        options: values.options,
    };
}

/** "Length: 16 inch · Colour: Black", or "Standard" when a variant has no options. */
export function variantLabel(options: VariantOption[]): string {
    return options.length ? options.map((o) => `${o.name}: ${o.value}`).join(" · ") : "Standard";
}
