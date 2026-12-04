import { destroyResource, getResource, type ResourceDetails } from "../../lib/cloudinary-admin.js";
import { errors } from "../../lib/errors.js";
import { verifiedPublicId, type UploadPurpose, type UploadResult } from "./media-service.js";
import { MAX_IMAGE_BYTES, MAX_VIDEO_BYTES, MAX_VIDEO_SECONDS } from "./product-media-schemas.js";

export type MediaKind = "IMAGE" | "VIDEO";
export type CheckedUpload = { publicId: string; kind: MediaKind; details: ResourceDetails };

const sizeLabel = (bytes: number) => `${Math.round(bytes / 1024 / 1024)} MB`;
export const resourceTypeOf = (kind: MediaKind) => (kind === "VIDEO" ? "video" : "image");

/**
 * A file the browser has just uploaded, checked against what Cloudinary says
 * about it (never the request): ours, in the purpose's folder, within the
 * size and length limits. A file that breaks a rule is deleted from
 * Cloudinary before the error, so nothing is left behind.
 */
export async function checkedUpload(
    purpose: UploadPurpose,
    kind: MediaKind,
    upload: UploadResult,
): Promise<CheckedUpload> {
    const publicId = verifiedPublicId(purpose, upload);
    const type = resourceTypeOf(kind);
    const details = await getResource(type, publicId);
    if (!details) {
        throw errors.validation({ upload: "This upload could not be found. Please try again." });
    }
    const refuse = async (message: string): Promise<never> => {
        await destroyResource(type, publicId);
        throw errors.validation({ upload: message });
    };
    const seconds = details.durationSec ?? 0;
    if (kind === "VIDEO" && seconds > MAX_VIDEO_SECONDS + 0.5) {
        await refuse(
            `Videos can be up to ${MAX_VIDEO_SECONDS} seconds; this one is ${Math.round(seconds)} seconds.`,
        );
    }
    const maxBytes = kind === "VIDEO" ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
    if (details.bytes > maxBytes) await refuse(`Files can be up to ${sizeLabel(maxBytes)}.`);
    return { publicId, kind, details };
}
