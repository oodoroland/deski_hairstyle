import { cloudinaryConfig, isGenuineUpload, signParams } from "../../lib/cloudinary.js";
import { env } from "../../lib/env.js";
import { errors } from "../../lib/errors.js";
import { currentWatermark, renditions } from "./media-renditions.js";

/**
 * Where each kind of upload lives, and what it may be. Product media is
 * authenticated: only signed URLs can fetch it (ADR-023). The logo is public,
 * since it is shown as it is and used as the watermark overlay.
 */
export const UPLOAD_PURPOSES = {
    logo: {
        folder: "deski/brand",
        resourceType: "image",
        formats: "png,jpg,jpeg,webp",
        authenticated: false,
    },
    productImage: {
        folder: "deski/products",
        resourceType: "image",
        formats: "jpg,jpeg,png,webp",
        authenticated: true,
    },
    productVideo: {
        folder: "deski/products",
        resourceType: "video",
        formats: "mp4,mov,webm",
        authenticated: true,
    },
    /** Customers' photos and videos (ADR-027): stored and shown like product media. */
    reviewImage: {
        folder: "deski/reviews",
        resourceType: "image",
        formats: "jpg,jpeg,png,webp",
        authenticated: true,
    },
    reviewVideo: {
        folder: "deski/reviews",
        resourceType: "video",
        formats: "mp4,mov,webm",
        authenticated: true,
    },
} as const;
export type UploadPurpose = keyof typeof UPLOAD_PURPOSES;

/**
 * Lets the browser upload straight to Cloudinary: we sign the folder and the
 * allowed formats, so the file can only land where this purpose says.
 * Signatures are only valid for an hour (Cloudinary's rule).
 */
export async function uploadSignature(purpose: UploadPurpose, now = new Date()) {
    const { cloudName, apiKey, apiSecret } = cloudinaryConfig();

    const rules = UPLOAD_PURPOSES[purpose];
    const params: Record<string, string | number> = {
        allowed_formats: rules.formats,
        folder: rules.folder,
        timestamp: Math.floor(now.getTime() / 1000),
        ...(rules.authenticated ? { type: "authenticated" } : {}),
    };
    if (rules.resourceType === "video") {
        // Start converting at once, in the versions the shop will serve.
        const watermark = await currentWatermark();
        params.eager = [
            renditions.videoStream(watermark),
            renditions.videoPoster(watermark),
            renditions.videoStatus(watermark),
        ].join("|");
        params.eager_async = "true";
        // Cloudinary says when they are ready (needs an address it can reach).
        if (env.PUBLIC_API_URL) {
            params.eager_notification_url = `${env.PUBLIC_API_URL}/webhooks/cloudinary`;
        }
    }
    return {
        uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/${rules.resourceType}/upload`,
        params: { ...params, api_key: apiKey, signature: signParams(params, apiSecret) },
    };
}

export type UploadResult = { publicId: string; version: number; signature: string };

/** Accepts an upload only if Cloudinary signed it for our account, in this purpose's folder. */
export function verifiedPublicId(purpose: UploadPurpose, upload: UploadResult): string {
    const { apiSecret } = cloudinaryConfig();
    const inFolder = upload.publicId.startsWith(`${UPLOAD_PURPOSES[purpose].folder}/`);
    if (!inFolder || !isGenuineUpload(upload, apiSecret)) {
        throw errors.validation({ upload: "This upload could not be verified. Please try again." });
    }
    return upload.publicId;
}

/** A display URL for an image, sized down and in the best format for the browser. */
export function imageUrl(publicId: string, width: number): string {
    const { cloudName } = cloudinaryConfig();
    return `https://res.cloudinary.com/${cloudName}/image/upload/c_limit,w_${width},f_auto,q_auto/${publicId}`;
}
