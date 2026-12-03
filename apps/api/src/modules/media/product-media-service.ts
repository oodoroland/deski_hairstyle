import type { Prisma } from "../../generated/prisma/client.js";
import { destroyInBackground, destroyResource, getResource } from "../../lib/cloudinary-admin.js";
import { errors } from "../../lib/errors.js";
import { prisma } from "../../lib/prisma.js";
import { currentWatermark, mediaUrls, renditions, type Watermark } from "./media-renditions.js";
import { verifiedPublicId } from "./media-service.js";
import {
    MAX_IMAGE_BYTES,
    MAX_MEDIA_PER_PRODUCT,
    MAX_VIDEO_BYTES,
    MAX_VIDEO_SECONDS,
    type MediaAttach,
} from "./product-media-schemas.js";

const mediaSelect = {
    id: true,
    kind: true,
    status: true,
    publicId: true,
    position: true,
    label: true,
    width: true,
    height: true,
    durationSec: true,
} satisfies Prisma.ProductMediaSelect;

type MediaRow = Prisma.ProductMediaGetPayload<{ select: typeof mediaSelect }>;
const resourceType = (kind: MediaRow["kind"]) => (kind === "VIDEO" ? "video" : "image");

/** The cover: the first video ready to play, else the first photo. */
export function coverId(media: Pick<MediaRow, "id" | "kind" | "status">[]): string | null {
    const video = media.find((item) => item.kind === "VIDEO" && item.status === "READY");
    return (video ?? media.find((item) => item.kind === "IMAGE"))?.id ?? null;
}

function toMedia(rows: MediaRow[], watermark: Watermark) {
    const cover = coverId(rows);
    return rows.map(({ publicId, ...row }) => ({
        ...row,
        isCover: row.id === cover,
        ...mediaUrls({ kind: row.kind, publicId }, watermark),
    }));
}

/** Locks the product row, so two uploads to one product are counted one after the other. */
async function lockProduct(tx: Prisma.TransactionClient, productId: string) {
    const [row] = await tx.$queryRaw<{ id: string }[]>`
        SELECT "id" FROM "Product" WHERE "id" = ${productId}::uuid FOR UPDATE`;
    if (!row) throw errors.notFound();
}

const sizeLabel = (bytes: number) => `${Math.round(bytes / 1024 / 1024)} MB`;

/**
 * Adds a file the browser has just uploaded. Its details (kind, length, size)
 * come from Cloudinary, never the request. A file that breaks a rule is
 * deleted from Cloudinary as well, so nothing is left behind.
 */
export async function attachMedia(productId: string, input: MediaAttach) {
    const purpose = input.kind === "VIDEO" ? "productVideo" : "productImage";
    const publicId = verifiedPublicId(purpose, input);
    const type = resourceType(input.kind);
    const details = await getResource(type, publicId);
    if (!details)
        throw errors.validation({ upload: "This upload could not be found. Please try again." });

    const refuse = async (error: Error) => {
        await destroyResource(type, publicId);
        throw error;
    };
    if (input.kind === "VIDEO" && (details.durationSec ?? 0) > MAX_VIDEO_SECONDS + 0.5) {
        await refuse(
            errors.validation({
                upload: `Videos can be up to ${MAX_VIDEO_SECONDS} seconds; this one is ${Math.round(details.durationSec ?? 0)} seconds.`,
            }),
        );
    }
    const maxBytes = input.kind === "VIDEO" ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
    if (details.bytes > maxBytes) {
        await refuse(errors.validation({ upload: `Files can be up to ${sizeLabel(maxBytes)}.` }));
    }

    const watermark = await currentWatermark();
    const ready =
        input.kind === "IMAGE" || details.derived.includes(renditions.videoStream(watermark));
    try {
        await prisma.$transaction(async (tx) => {
            await lockProduct(tx, productId);
            const count = await tx.productMedia.count({ where: { productId } });
            if (count >= MAX_MEDIA_PER_PRODUCT) {
                throw errors.conflict(
                    `A product can have up to ${MAX_MEDIA_PER_PRODUCT} photos and videos. Remove one first.`,
                );
            }
            await tx.productMedia.create({
                data: {
                    productId,
                    publicId,
                    kind: input.kind,
                    status: ready ? "READY" : "PROCESSING",
                    position: count,
                    width: details.width,
                    height: details.height,
                    bytes: details.bytes,
                    durationSec: input.kind === "VIDEO" ? (details.durationSec ?? 0) : null,
                },
            });
        });
    } catch (error) {
        await destroyResource(type, publicId);
        throw error;
    }
    return listMedia(productId);
}

/**
 * The product's media in order, with signed URLs. Videos still converting are
 * checked with Cloudinary here, so the dashboard sees them become ready by
 * asking again (production can also be told by Cloudinary; see the plan).
 */
export async function listMedia(productId: string) {
    const product = await prisma.product.findUnique({
        where: { id: productId },
        select: { id: true },
    });
    if (!product) throw errors.notFound();
    const watermark = await currentWatermark();
    const rows = await prisma.productMedia.findMany({
        where: { productId },
        select: mediaSelect,
        orderBy: { position: "asc" },
    });
    const stream = renditions.videoStream(watermark);
    for (const row of rows.filter((item) => item.status === "PROCESSING")) {
        const details = await getResource("video", row.publicId).catch(() => null);
        if (details?.derived.includes(stream)) {
            await prisma.productMedia.update({ where: { id: row.id }, data: { status: "READY" } });
            row.status = "READY";
        }
    }
    return toMedia(rows, watermark);
}

/**
 * A video whose conversions Cloudinary says are done (its notification, or the
 * dashboard asking): checked with Cloudinary, then marked ready. Unknown or
 * already-ready files are ignored, so repeated notifications are harmless.
 */
export async function markReadyIfConverted(publicId: string): Promise<boolean> {
    const row = await prisma.productMedia.findUnique({
        where: { publicId },
        select: { id: true, status: true },
    });
    if (!row || row.status === "READY") return false;
    const stream = renditions.videoStream(await currentWatermark());
    const details = await getResource("video", publicId);
    if (!details?.derived.includes(stream)) return false;
    await prisma.productMedia.update({ where: { id: row.id }, data: { status: "READY" } });
    return true;
}

export async function setLabel(productId: string, mediaId: string, label: string) {
    const { count } = await prisma.productMedia.updateMany({
        where: { id: mediaId, productId },
        data: { label },
    });
    if (count === 0) throw errors.notFound();
    return listMedia(productId);
}

/** `ids` must be exactly this product's media, in the new order. */
export async function reorderMedia(productId: string, ids: string[]) {
    await prisma.$transaction(async (tx) => {
        await lockProduct(tx, productId);
        const current = await tx.productMedia.findMany({
            where: { productId },
            select: { id: true },
        });
        const same =
            ids.length === current.length &&
            new Set(ids).size === ids.length &&
            current.every((item) => ids.includes(item.id));
        if (!same)
            throw errors.validation({ ids: "The order must list each photo and video once." });
        // Slots are unique per product but checked at commit, so swaps are fine.
        for (const [position, id] of ids.entries()) {
            await tx.productMedia.update({ where: { id }, data: { position } });
        }
    });
    return listMedia(productId);
}

export async function deleteMedia(productId: string, mediaId: string) {
    const removed = await prisma.$transaction(async (tx) => {
        await lockProduct(tx, productId);
        const row = await tx.productMedia.findFirst({
            where: { id: mediaId, productId },
            select: { publicId: true, kind: true, position: true },
        });
        if (!row) throw errors.notFound();
        await tx.productMedia.delete({ where: { id: mediaId } });
        // Close the gap, so positions stay 0..n-1.
        await tx.productMedia.updateMany({
            where: { productId, position: { gt: row.position } },
            data: { position: { decrement: 1 } },
        });
        return row;
    });
    destroyInBackground([{ resourceType: resourceType(removed.kind), publicId: removed.publicId }]);
    return listMedia(productId);
}
