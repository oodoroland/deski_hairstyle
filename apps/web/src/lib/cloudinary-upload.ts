import { z } from "zod";
import { apiRequest } from "./api-client";

/** Matches the API's upload purposes (apps/api media-service.ts). */
export type UploadPurpose =
    "logo" | "productImage" | "productVideo" | "reviewImage" | "reviewVideo";

const signatureSchema = z.object({
    uploadUrl: z.string().url(),
    params: z.record(z.string(), z.union([z.string(), z.number()])),
});

const cloudinaryAnswerSchema = z.object({
    public_id: z.string(),
    version: z.number(),
    signature: z.string(),
});

/** Cloudinary's own signed answer; the API checks it before using the file. */
export type UploadResult = { publicId: string; version: number; signature: string };

const OWNER_SIGNATURE_PATH = "/admin/media/upload-signature";

export class UploadError extends Error {
    override name = "UploadError";
}

/**
 * Uploads a file straight from the browser to Cloudinary (no file bytes pass
 * through our API): the API signs where it may go, Cloudinary stores it and
 * answers with a signature the API verifies. XHR, not fetch, so large videos
 * can report progress. `signaturePath` is the owner's by default; a buyer's
 * review link has its own.
 */
export async function uploadFile(
    file: File,
    purpose: UploadPurpose,
    onProgress?: (percent: number) => void,
    signaturePath = OWNER_SIGNATURE_PATH,
): Promise<UploadResult> {
    const { uploadUrl, params } = await apiRequest(signaturePath, {
        method: "POST",
        json: { purpose },
        schema: signatureSchema,
    });
    const form = new FormData();
    for (const [key, value] of Object.entries(params)) form.append(key, String(value));
    form.append("file", file);

    const body = await new Promise<unknown>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", uploadUrl);
        xhr.responseType = "json";
        xhr.upload.onprogress = (event) => {
            if (event.lengthComputable)
                onProgress?.(Math.round((event.loaded / event.total) * 100));
        };
        xhr.onload = () =>
            xhr.status >= 200 && xhr.status < 300
                ? resolve(xhr.response)
                : reject(new UploadError(cloudinaryMessage(xhr.response)));
        xhr.onerror = () =>
            reject(new UploadError("The upload failed. Check your connection and try again."));
        xhr.send(form);
    });
    const answer = cloudinaryAnswerSchema.parse(body);
    return { publicId: answer.public_id, version: answer.version, signature: answer.signature };
}

/** Cloudinary explains refusals (wrong format, too large) in error.message. */
function cloudinaryMessage(response: unknown): string {
    const message = (response as { error?: { message?: unknown } } | null)?.error?.message;
    if (typeof message === "string" && /format/i.test(message)) {
        return "That file type is not allowed. Use a PNG, JPG or WebP image.";
    }
    return "The upload was refused. Please try a different file.";
}
