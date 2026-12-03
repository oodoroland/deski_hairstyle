import { z } from "zod";
import { uploadResultSchema } from "./media-schemas.js";

export const MAX_MEDIA_PER_PRODUCT = 5;
export const MAX_VIDEO_SECONDS = 60;
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 100 * 1024 * 1024;

export const mediaAttachSchema = uploadResultSchema.extend({
    kind: z.enum(["IMAGE", "VIDEO"], "Choose a photo or video."),
});
export type MediaAttach = z.infer<typeof mediaAttachSchema>;

export const mediaLabelSchema = z.strictObject({
    label: z.string().trim().max(40, "At most 40 characters."),
});

export const mediaOrderSchema = z.strictObject({
    ids: z.array(z.uuid()).min(1).max(MAX_MEDIA_PER_PRODUCT),
});
