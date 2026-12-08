import { z } from "zod";

/**
 * Web-side review shapes. The API owns the rules (apps/api review-schemas.ts):
 * one video or up to three photos, a first name up to 40 characters, a quote
 * up to 200. Update together (ADR-008).
 */
export const MAX_REVIEW_PHOTOS = 3;
export const MAX_NAME = 40;
export const MAX_QUOTE = 200;

export const reviewSchema = z.object({
    id: z.string(),
    status: z.enum(["PENDING", "APPROVED"]),
    source: z.enum(["OWNER", "BUYER"]),
    name: z.string(),
    quote: z.string(),
    createdAt: z.string(),
    product: z.object({ id: z.string(), name: z.string(), slug: z.string() }).nullable(),
    media: z.array(
        z.object({
            id: z.string(),
            kind: z.enum(["IMAGE", "VIDEO"]),
            status: z.enum(["PROCESSING", "READY"]),
            thumbUrl: z.string(),
            url: z.string(),
            posterUrl: z.string().nullable(),
        }),
    ),
});
export type Review = z.infer<typeof reviewSchema>;
export type ReviewStatus = Review["status"];

export const reviewListResponseSchema = z.object({ reviews: z.array(reviewSchema) });
export const reviewResponseSchema = z.object({ review: reviewSchema });
