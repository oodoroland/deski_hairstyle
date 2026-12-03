import { z } from "zod";

/**
 * Web-side product media shapes. The API owns the rules
 * (apps/api product-media-schemas.ts). Update together (ADR-008).
 */
export const MAX_MEDIA = 5;
export const MAX_VIDEO_SECONDS = 60;
export const MAX_IMAGE_MB = 10;
export const MAX_VIDEO_MB = 100;
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const VIDEO_TYPES = ["video/mp4", "video/quicktime", "video/webm"];

export const mediaItemSchema = z.object({
    id: z.string(),
    kind: z.enum(["IMAGE", "VIDEO"]),
    /** PROCESSING: a video Cloudinary is still converting. */
    status: z.enum(["PROCESSING", "READY"]),
    position: z.number(),
    label: z.string(),
    width: z.number(),
    height: z.number(),
    durationSec: z.number().nullable(),
    isCover: z.boolean(),
    thumbUrl: z.string(),
    url: z.string(),
    posterUrl: z.string().nullable(),
});
export type MediaItem = z.infer<typeof mediaItemSchema>;

export const mediaListResponseSchema = z.object({ media: z.array(mediaItemSchema) });

/** "0:24" */
export function formatDuration(seconds: number): string {
    const whole = Math.round(seconds);
    return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}
