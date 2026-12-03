import { createHash, timingSafeEqual } from "node:crypto";
import { env } from "./env.js";
import { AppError } from "./errors.js";

/**
 * Cloudinary signing (ADR-023). Everything here is local: signatures are a
 * SHA-1 over sorted parameters plus the API secret, so nothing calls Cloudinary
 * and the secret never leaves the API.
 */
export type CloudinaryConfig = { cloudName: string; apiKey: string; apiSecret: string };

export function cloudinaryConfig(): CloudinaryConfig {
    const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = env;
    if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
        throw new AppError(
            503,
            "MEDIA_NOT_CONFIGURED",
            "Uploads are not set up yet. Add the Cloudinary keys to the API's environment.",
        );
    }
    return {
        cloudName: CLOUDINARY_CLOUD_NAME,
        apiKey: CLOUDINARY_API_KEY,
        apiSecret: CLOUDINARY_API_SECRET,
    };
}

export function isCloudinaryConfigured(): boolean {
    return Boolean(
        env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET,
    );
}

const sha1 = (value: string) => createHash("sha1").update(value).digest("hex");

/** Cloudinary's rule: "a=1&b=2" sorted by name, empty values left out, then the secret. */
export function signParams(params: Record<string, string | number>, secret: string): string {
    const query = Object.keys(params)
        .filter((key) => params[key] !== "")
        .sort()
        .map((key) => `${key}=${params[key]}`)
        .join("&");
    return sha1(query + secret);
}

/**
 * Proves an upload result came from Cloudinary for our account: its response
 * signature covers public_id and version. Constant-time compare.
 */
export function isGenuineUpload(
    upload: { publicId: string; version: number; signature: string },
    secret: string,
): boolean {
    const expected = Buffer.from(
        signParams({ public_id: upload.publicId, version: upload.version }, secret),
    );
    const given = Buffer.from(upload.signature);
    return expected.length === given.length && timingSafeEqual(expected, given);
}

export type ResourceType = "image" | "video";

/**
 * A signed delivery URL for an authenticated asset: Cloudinary serves only
 * URLs whose signature covers the exact transformation, so originals and
 * unwatermarked versions cannot be fetched. Signature: first 8 characters of
 * URL-safe base64 SHA-1 over "transformation/public_id" plus the secret.
 */
export function signedDeliveryUrl(
    config: CloudinaryConfig,
    resourceType: ResourceType,
    transformation: string,
    publicId: string,
): string {
    const toSign = `${transformation}/${publicId}`;
    const signature = createHash("sha1")
        .update(toSign + config.apiSecret)
        .digest("base64")
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .slice(0, 8);
    return `https://res.cloudinary.com/${config.cloudName}/${resourceType}/authenticated/s--${signature}--/${toSign}`;
}

/** Notifications older than this are refused, so a captured one cannot be replayed. */
const NOTIFICATION_MAX_AGE_SECONDS = 2 * 60 * 60;

/**
 * Proves a notification came from Cloudinary: X-Cld-Signature is SHA-1 over the
 * raw body, then the X-Cld-Timestamp value, then the secret.
 */
export function isGenuineNotification(
    rawBody: string,
    timestamp: string | undefined,
    signature: string | undefined,
    secret: string,
    now = Date.now(),
): boolean {
    if (!timestamp || !signature || !/^\d+$/.test(timestamp)) return false;
    if (Math.abs(now / 1000 - Number(timestamp)) > NOTIFICATION_MAX_AGE_SECONDS) return false;
    const expected = Buffer.from(sha1(rawBody + timestamp + secret));
    const given = Buffer.from(signature);
    return expected.length === given.length && timingSafeEqual(expected, given);
}
