import { z } from "zod";
import { uploadResultSchema } from "../media/media-schemas.js";

export const MAX_REVIEW_PHOTOS = 3;

export const reviewMediaSchema = uploadResultSchema.extend({
    kind: z.enum(["IMAGE", "VIDEO"], "Choose a photo or video."),
});

/** Up to three photos, or one video: what the home row can show well. */
const mediaListSchema = z
    .array(reviewMediaSchema)
    .min(1, "Add a photo or a video.")
    .max(MAX_REVIEW_PHOTOS, `Up to ${MAX_REVIEW_PHOTOS} photos.`)
    .refine(
        (media) => !media.some((m) => m.kind === "VIDEO") || media.length === 1,
        "Add one video, or up to three photos.",
    );

/** First name and quote, with errors worded for whoever fills them in. */
const reviewText = (missingName: string, missingQuote: string) => ({
    name: z.string(missingName).trim().min(1, missingName).max(40, "At most 40 characters."),
    quote: z.string(missingQuote).trim().min(1, missingQuote).max(200, "At most 200 characters."),
});

/** A review the owner posts (e.g. one a customer sent on WhatsApp). */
export const ownerReviewSchema = z.strictObject({
    ...reviewText("Give the customer's first name.", "Add what they said."),
    productId: z.uuid("Choose a style.").nullable().default(null),
    media: mediaListSchema,
});
export type OwnerReviewInput = z.infer<typeof ownerReviewSchema>;

export const reviewListQuerySchema = z.object({
    status: z.enum(["PENDING", "APPROVED"], "Choose waiting or live.").optional(),
});

/** What a buyer sends through their review link: their consent is required. */
export const buyerReviewSchema = z.strictObject({
    ...reviewText("Add your first name.", "Tell us, in a few words, how you feel in it."),
    consent: z.literal(true, "Tick the box so we can share your look."),
    media: mediaListSchema,
});
export type BuyerReviewInput = z.infer<typeof buyerReviewSchema>;

export const linkSignatureSchema = z.strictObject({
    purpose: z.enum(["reviewImage", "reviewVideo"], "Choose a photo or video."),
});
