import { z } from "zod";

/** ₦10,000,000 — far above any real price; keeps values well inside a 32-bit int. */
export const MAX_PRICE_KOBO = 1_000_000_000;
export const MAX_OPTIONS_PER_VARIANT = 5;

const name = z.string().trim().min(1, "Required.").max(120, "At most 120 characters.");

export const categoryInputSchema = z.strictObject({ name });
export type CategoryInput = z.infer<typeof categoryInputSchema>;

const option = z.strictObject({
    name: z.string().trim().min(1, "Required.").max(40, "At most 40 characters."),
    value: z.string().trim().min(1, "Required.").max(80, "At most 80 characters."),
});

const options = z
    .array(option)
    .max(MAX_OPTIONS_PER_VARIANT, `At most ${MAX_OPTIONS_PER_VARIANT} options.`)
    .refine(
        (list) => new Set(list.map((o) => o.name.toLowerCase())).size === list.length,
        "Each option name can appear once.",
    );
export type VariantOption = z.infer<typeof option>;

const skuText = z
    .string()
    .trim()
    .max(64, "At most 64 characters.")
    .regex(/^[A-Za-z0-9._-]*$/, "Letters, numbers, dot, dash and underscore only.")
    .transform((value) => value.toUpperCase());

const priceKobo = z
    .number()
    .int("Must be a whole number of kobo.")
    .positive("Must be greater than zero.")
    .max(MAX_PRICE_KOBO, "Price is too high.");

export const COMPARE_AT_PRICE_MESSAGE = "Old price must be higher than the price.";

export const variantInputSchema = z
    .strictObject({
        /** Absent, null or blank: generated from the product name (sku.ts). */
        sku: skuText.nullish().transform((value) => value || null),
        options: options.default([]),
        priceKobo,
        compareAtPriceKobo: priceKobo.nullable().default(null),
    })
    .refine((v) => v.compareAtPriceKobo === null || v.compareAtPriceKobo > v.priceKobo, {
        path: ["compareAtPriceKobo"],
        message: COMPARE_AT_PRICE_MESSAGE,
    });
export type VariantInput = z.infer<typeof variantInputSchema>;

/** Price pairs are checked against stored values in the service, since either may be omitted. */
export const variantUpdateSchema = z
    .strictObject({
        sku: skuText.pipe(z.string().min(1, "Required.")),
        options,
        priceKobo,
        compareAtPriceKobo: priceKobo.nullable(),
        isActive: z.boolean(),
        // Only "make this the default"; un-setting happens by choosing another.
        isDefault: z.literal(true),
    })
    .partial();
export type VariantUpdate = z.infer<typeof variantUpdateSchema>;

const description = z.string().trim().max(5000, "At most 5000 characters.");
const categoryId = z.uuid("Choose a valid category.").nullable();

export const productCreateSchema = z.strictObject({
    name,
    description: description.default(""),
    categoryId: categoryId.default(null),
    variant: variantInputSchema,
});
export type ProductCreate = z.infer<typeof productCreateSchema>;

export const productUpdateSchema = z.strictObject({ name, description, categoryId }).partial();
export type ProductUpdate = z.infer<typeof productUpdateSchema>;

export const listQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
});
export type ListQuery = z.infer<typeof listQuerySchema>;
