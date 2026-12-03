import { cloudinaryConfig, signParams, type ResourceType } from "./cloudinary.js";
import { logger } from "./logger.js";

/**
 * The only calls the API makes to Cloudinary (ADR-023), kept here so tests can
 * replace them. Read the true details of an uploaded file, and delete one.
 */
export type ResourceDetails = {
    resourceType: ResourceType;
    width: number;
    height: number;
    bytes: number;
    durationSec: number | null;
    /** Transformation strings already generated (eager), e.g. for videos. */
    derived: string[];
};

const TIMEOUT_MS = 10_000;

function authHeader() {
    const { apiKey, apiSecret } = cloudinaryConfig();
    return `Basic ${Buffer.from(`${apiKey}:${apiSecret}`).toString("base64")}`;
}

/** Null when Cloudinary has no such authenticated file. */
export async function getResource(
    resourceType: ResourceType,
    publicId: string,
): Promise<ResourceDetails | null> {
    const { cloudName } = cloudinaryConfig();
    const url = `https://api.cloudinary.com/v1_1/${cloudName}/resources/${resourceType}/authenticated/${publicId}`;
    const res = await fetch(url, {
        headers: { authorization: authHeader() },
        signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`Cloudinary resource lookup failed: ${res.status}`);
    const body = (await res.json()) as {
        resource_type: ResourceType;
        width: number;
        height: number;
        bytes: number;
        duration?: number;
        derived?: { transformation: string }[];
    };
    return {
        resourceType: body.resource_type,
        width: body.width,
        height: body.height,
        bytes: body.bytes,
        durationSec: body.duration ?? null,
        derived: (body.derived ?? []).map((item) => item.transformation),
    };
}

/**
 * Deletes files without making the owner wait: Cloudinary can take seconds per
 * file (videos have several versions). Failures are logged inside.
 */
export function destroyInBackground(
    files: {
        resourceType: ResourceType;
        publicId: string;
        deliveryType?: "authenticated" | "upload";
    }[],
): void {
    void (async () => {
        for (const file of files) {
            await destroyResource(file.resourceType, file.publicId, file.deliveryType);
        }
    })();
}

/**
 * Best effort: a file left behind costs a little storage, never correctness.
 * Product media is "authenticated"; the logo is a public "upload".
 */
export async function destroyResource(
    resourceType: ResourceType,
    publicId: string,
    deliveryType: "authenticated" | "upload" = "authenticated",
): Promise<void> {
    const { cloudName, apiKey, apiSecret } = cloudinaryConfig();
    const params = {
        public_id: publicId,
        timestamp: Math.floor(Date.now() / 1000),
        type: deliveryType,
    };
    const form = new URLSearchParams({
        ...Object.fromEntries(Object.entries(params).map(([key, value]) => [key, String(value)])),
        api_key: apiKey,
        signature: signParams(params, apiSecret),
    });
    try {
        const res = await fetch(
            `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/destroy`,
            {
                method: "POST",
                body: form,
                signal: AbortSignal.timeout(TIMEOUT_MS),
            },
        );
        if (!res.ok) logger.warn({ publicId, status: res.status }, "Cloudinary delete failed");
    } catch (error) {
        logger.warn({ publicId, err: error }, "Cloudinary delete failed");
    }
}
