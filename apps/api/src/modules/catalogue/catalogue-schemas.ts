import { z } from "zod";
import { sanitizeDescription, textLength } from "../../lib/sanitize-html.js";
import { openingStockSchema } from "../inventory/inventory-schemas.js";
import { optionsKey } from "./options-key.js";
import { sameOptionNames } from "./product-options.js";

/** ₦10,000,000 — far above any real price; keeps values well inside a 32-bit int. */
export const MAX_PRICE_KOBO = 1_000_000_000;
export const MAX_OPTIONS_PER_VARIANT = 5;
/** Lengths × textures × colours grows fast; a cap stops a careless selection creating hundreds. */
export const MAX_VARIANTS_ON_CREATE = 50;

const name = z.string().trim().min(1, "Required.").max(120, "At most 120 characters.");

/**
 * Category names read the same everywhere (menus, tiles, filters): each word
 * starts with a capital, "lace wigs" becomes "Lace Wigs". Capitals typed
 * inside a word stay, so "HD lace" becomes "HD Lace", not "Hd Lace".
 */
export function categoryName(value: string): string {
    return value
        .split(/\s+/)
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
}

export const categoryInputSchema = z.strictObject({ name: name.transform(categoryName) });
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

/** A new option for every existing variant: its name and the value they all get. */
export const optionAddSchema = option;
export type OptionAdd = VariantOption;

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

export const COMPARE_AT_PRICE_MESSAGE = "Compare-at price must be higher than the price.";

export const variantInputSchema = z
    .strictObject({
        /** Absent, null or blank: generated from the product name (sku.ts). */
        sku: skuText.nullish().transform((value) => value || null),
        options: options.default([]),
        priceKobo,
        compareAtPriceKobo: priceKobo.nullable().default(null),
        /** Admin only. May be above the price (e.g. clearance), so not compared. */
        costPriceKobo: priceKobo.nullable().default(null),
        openingStock: openingStockSchema,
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
        costPriceKobo: priceKobo.nullable(),
        isActive: z.boolean(),
        // Only "make this the default"; un-setting happens by choosing another.
        isDefault: z.literal(true),
    })
    .partial();
export type VariantUpdate = z.infer<typeof variantUpdateSchema>;

export const MAX_DESCRIPTION_TEXT = 1000;

/** Rich-text HTML from the editor: sanitised here, then limited by visible length. */
const description = z
    .string()
    .max(20_000, "Description is too long.")
    .transform(sanitizeDescription)
    .refine((html) => textLength(html) <= MAX_DESCRIPTION_TEXT, {
        message: `At most ${MAX_DESCRIPTION_TEXT} characters.`,
    });

export const MAX_TAGS = 20;

/** Free-form labels. Duplicates (any case) are rejected. */
const tags = z
    .array(z.string().trim().min(1, "Required.").max(30, "At most 30 characters."))
    .max(MAX_TAGS, `At most ${MAX_TAGS} tags.`)
    .refine(
        (list) => new Set(list.map((t) => t.toLowerCase())).size === list.length,
        "Each tag can appear once.",
    );

/** Shop sections a style can be shown under; the web names them. */
export const PRODUCT_LOOKS = ["EVERYDAY", "OCCASION", "GLUELESS"] as const;
export type ProductLook = (typeof PRODUCT_LOOKS)[number];

const looks = z
    .array(z.enum(PRODUCT_LOOKS, "Choose a known shop section."))
    .refine((list) => new Set(list).size === list.length, "Each section can be chosen once.");

export const PRODUCT_STATUSES = ["DRAFT", "PUBLISHED"] as const;
const status = z.enum(PRODUCT_STATUSES);
/**
 * ISO date-time; a future value on a PUBLISHED product means "scheduled".
 * Refinements below check `instanceof Date`: Zod 4 runs object refinements even
 * after a field failed, so the value may still be the raw (invalid) input.
 */
const publishAt = z.iso
    .datetime({ offset: true })
    .transform((value) => new Date(value))
    .nullable();

export const PUBLISH_AT_MESSAGE = "Only a published product can have a publish date.";

export const MAX_FEATURES = 10;

/** Short selling points shown as a list in the shop. Duplicates (any case) are rejected. */
const features = z
    .array(z.string().trim().min(1, "Required.").max(80, "At most 80 characters."))
    .max(MAX_FEATURES, `At most ${MAX_FEATURES} features.`)
    .refine(
        (list) => new Set(list.map((f) => f.toLowerCase())).size === list.length,
        "Each feature can appear once.",
    );
const categoryId = z.uuid("Choose a valid category.").nullable();

export const productCreateSchema = z
    .strictObject({
        name,
        description: description.default(""),
        features: features.default([]),
        tags: tags.default([]),
        looks: looks.default([]),
        categoryId: categoryId.default(null),
        status: status.default("PUBLISHED"),
        publishAt: publishAt.default(null),
        /** One per combination of option values; at least one, and no two alike. */
        variants: z
            .array(variantInputSchema)
            .min(1, "Add at least one variant.")
            .max(MAX_VARIANTS_ON_CREATE, `At most ${MAX_VARIANTS_ON_CREATE} variants at once.`)
            .refine(
                (list) => list.every((v) => sameOptionNames(v.options, list[0]!.options)),
                "Every variant needs the same options, e.g. each has a Length and a Texture.",
            )
            .refine(
                (list) => new Set(list.map((v) => optionsKey(v.options))).size === list.length,
                "Two variants have the same options.",
            ),
        /** Index into variants of the one shown first in the shop. */
        defaultIndex: z.number().int().min(0).default(0),
    })
    .refine((p) => p.defaultIndex < p.variants.length, {
        path: ["defaultIndex"],
        message: "Choose one of the variants as the default.",
    })
    .refine((p) => !(p.publishAt instanceof Date) || p.status === "PUBLISHED", {
        path: ["publishAt"],
        message: PUBLISH_AT_MESSAGE,
    })
    .refine((p) => !(p.publishAt instanceof Date) || p.publishAt.getTime() > Date.now(), {
        path: ["publishAt"],
        message: "Choose a time in the future.",
    });
export type ProductCreate = z.infer<typeof productCreateSchema>;

/** status and publishAt are checked against stored values in the service (either may be omitted). */
export const productUpdateSchema = z
    .strictObject({ name, description, features, tags, looks, categoryId, status, publishAt })
    .partial();
export type ProductUpdate = z.infer<typeof productUpdateSchema>;

export const PRODUCT_STOCK_STATUSES = ["in", "low", "out"] as const;
export type ProductStockStatus = (typeof PRODUCT_STOCK_STATUSES)[number];

export const productListQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    /** Product name or any variant SKU. */
    q: z.string().trim().max(120).default(""),
    categoryId: z.uuid().optional(),
    status: z.enum(PRODUCT_STOCK_STATUSES).optional(),
    sort: z.enum(["name", "updated"]).default("updated"),
    dir: z.enum(["asc", "desc"]).default("desc"),
});
export type ProductListQuery = z.infer<typeof productListQuerySchema>;
