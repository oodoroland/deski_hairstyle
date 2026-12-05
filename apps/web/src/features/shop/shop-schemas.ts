import { z } from "zod";

/**
 * Public shop shapes. The API owns them (apps/api storefront-shapes.ts);
 * update in the same PR as any change there (ADR-008).
 */

const priceRange = z.object({ minKobo: z.number(), maxKobo: z.number() }).nullable();

const trustItemSchema = z.object({
    icon: z.enum(["TRUCK", "SHIELD", "RETURN", "CLOCK", "CHAT", "BADGE"]),
    title: z.string(),
    text: z.string(),
});
export type ShopTrustItem = z.infer<typeof trustItemSchema>;

export const shopSchema = z.object({
    name: z.string(),
    tagline: z.string(),
    /** E.164, e.g. +2348031234567, or null when not set. */
    whatsappPhone: z.string().nullable(),
    contactPhone: z.string(),
    instagramHandle: z.string(),
    tiktokHandle: z.string(),
    logoUrl: z.string().nullable(),
    trustItems: z.array(trustItemSchema),
    /** Categories with styles in the showroom, by name, each with a cover photo (or null). */
    categories: z.array(
        z.object({
            name: z.string(),
            slug: z.string(),
            imageUrl: z.string().nullable().default(null),
        }),
    ),
    /** Looks with styles, in order, each with a cover photo (or null). Unknown slugs are dropped by the shop. */
    looks: z.array(z.object({ slug: z.string(), imageUrl: z.string().nullable() })).default([]),
    // Defaults so the shop still works while an older API is live.
    styleCount: z.int().nonnegative().default(0),
});
export type Shop = z.infer<typeof shopSchema>;

const optionSchema = z.object({ name: z.string(), value: z.string() });

const variantSchema = z.object({
    id: z.string(),
    options: z.array(optionSchema),
    priceKobo: z.number(),
    compareAtPriceKobo: z.number().nullable(),
    isDefault: z.boolean(),
    inStock: z.boolean(),
});
export type StyleVariant = z.infer<typeof variantSchema>;

const mediaSchema = z.object({
    id: z.string(),
    kind: z.enum(["IMAGE", "VIDEO"]),
    label: z.string(),
    url: z.string(),
    posterUrl: z.string().nullable(),
    cardUrl: z.string(),
    width: z.number(),
    height: z.number(),
    durationSec: z.number().nullable(),
});
export type StyleMedia = z.infer<typeof mediaSchema>;

const styleCardSchema = z.object({
    slug: z.string(),
    name: z.string(),
    price: priceRange,
    /** The cheapest version's old price, shown crossed out; null when not on sale. */
    compareAtKobo: z.number().nullable().default(null),
    inStock: z.boolean(),
    hasVideo: z.boolean(),
    imageUrl: z.string().nullable(),
    /** Lengths on sale as the owner typed them ("16\""); empty without a Length option. */
    lengths: z.array(z.string()).default([]),
    /** Added in the last 30 days. */
    isNew: z.boolean().default(false),
});
export type StyleCard = z.infer<typeof styleCardSchema>;

export const stylesResponseSchema = z.object({ styles: z.array(styleCardSchema) });

/** An approved customer review for the home row (ADR-027). */
export const publicReviewSchema = z.object({
    id: z.string(),
    name: z.string(),
    quote: z.string(),
    style: z.object({ name: z.string(), slug: z.string() }).nullable(),
    media: z
        .array(
            z.object({
                kind: z.enum(["IMAGE", "VIDEO"]),
                url: z.string(),
                posterUrl: z.string().nullable(),
                cardUrl: z.string(),
                width: z.number(),
                height: z.number(),
            }),
        )
        .min(1),
});
export type PublicReview = z.infer<typeof publicReviewSchema>;
export const reviewsResponseSchema = z.object({ reviews: z.array(publicReviewSchema) });

export const styleResponseSchema = z.object({
    style: z.object({
        slug: z.string(),
        name: z.string(),
        /** HTML, sanitised by the API when saved. */
        description: z.string(),
        features: z.array(z.string()),
        category: z.object({ name: z.string(), slug: z.string() }).nullable(),
        options: z.array(z.object({ name: z.string(), values: z.array(z.string()) })),
        variants: z.array(variantSchema),
        price: priceRange,
        media: z.array(mediaSchema),
        previewImageUrl: z.string().nullable(),
        /** Approved customers wearing it, newest first. */
        reviews: z.array(publicReviewSchema),
    }),
});
export type Style = z.infer<typeof styleResponseSchema>["style"];

export const bagResponseSchema = z.object({
    items: z.array(
        variantSchema.extend({
            label: z.string(),
            style: z.object({
                slug: z.string(),
                name: z.string(),
                imageUrl: z.string().nullable(),
            }),
        }),
    ),
});
export type BagItemDetails = z.infer<typeof bagResponseSchema>["items"][number];
