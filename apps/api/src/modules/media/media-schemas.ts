import { z } from "zod";

/** What the browser sends back after uploading: Cloudinary's own signed answer. */
export const uploadResultSchema = z.strictObject({
    publicId: z.string().min(1).max(255),
    version: z.number().int().positive(),
    signature: z.string().regex(/^[a-f0-9]{40}$/, "Invalid upload signature."),
});
