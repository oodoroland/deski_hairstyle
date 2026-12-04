import type { Prisma } from "../../generated/prisma/client.js";
import { destroyInBackground, destroyResource } from "../../lib/cloudinary-admin.js";
import { errors } from "../../lib/errors.js";
import { prisma } from "../../lib/prisma.js";
import { checkedUpload, resourceTypeOf, type CheckedUpload } from "../media/checked-upload.js";
import { currentWatermark, mediaUrls, renditions } from "../media/media-renditions.js";
import { refreshConvertingVideos } from "./review-media-status.js";
import type { OwnerReviewInput } from "./review-schemas.js";

const reviewSelect = {
    id: true,
    status: true,
    source: true,
    name: true,
    quote: true,
    approvedAt: true,
    createdAt: true,
    product: { select: { id: true, name: true, slug: true } },
    media: {
        select: { id: true, kind: true, status: true, publicId: true, durationSec: true },
        orderBy: { position: "asc" },
    },
} satisfies Prisma.ReviewSelect;
type ReviewRow = Prisma.ReviewGetPayload<{ select: typeof reviewSelect }>;

/** Checks every file with Cloudinary; if one is refused, the ones already checked are deleted too. */
export async function checkAll(media: OwnerReviewInput["media"]): Promise<CheckedUpload[]> {
    const checked: CheckedUpload[] = [];
    try {
        for (const file of media) {
            const purpose = file.kind === "VIDEO" ? "reviewVideo" : "reviewImage";
            checked.push(await checkedUpload(purpose, file.kind, file));
        }
    } catch (error) {
        deleteFiles(checked);
        throw error;
    }
    return checked;
}

export function deleteFiles(files: { kind: "IMAGE" | "VIDEO"; publicId: string }[]) {
    destroyInBackground(
        files.map((f) => ({ resourceType: resourceTypeOf(f.kind), publicId: f.publicId })),
    );
}

/** A video is ready once Cloudinary has made the version the shop streams. */
export async function isReady(file: CheckedUpload) {
    if (file.kind === "IMAGE") return true;
    return file.details.derived.includes(renditions.videoStream(await currentWatermark()));
}

/** The owner's own review goes live at once: they are the one who approves. */
export async function createOwnerReview(input: OwnerReviewInput) {
    if (input.productId) {
        const product = await prisma.product.findUnique({
            where: { id: input.productId },
            select: { id: true },
        });
        if (!product) throw errors.validation({ productId: "This style no longer exists." });
    }
    const files = await checkAll(input.media);
    try {
        const media = await Promise.all(
            files.map(async (file, position) => ({
                kind: file.kind,
                status: (await isReady(file)) ? ("READY" as const) : ("PROCESSING" as const),
                publicId: file.publicId,
                position,
                width: file.details.width,
                height: file.details.height,
                bytes: file.details.bytes,
                durationSec: file.kind === "VIDEO" ? (file.details.durationSec ?? 0) : null,
            })),
        );
        const row = await prisma.review.create({
            data: {
                status: "APPROVED",
                source: "OWNER",
                name: input.name,
                quote: input.quote,
                approvedAt: new Date(),
                productId: input.productId,
                media: { create: media },
            },
            select: reviewSelect,
        });
        return toAdminReview(row, await currentWatermark());
    } catch (error) {
        for (const file of files) await destroyResource(resourceTypeOf(file.kind), file.publicId);
        throw error;
    }
}

function toAdminReview(row: ReviewRow, watermark: Awaited<ReturnType<typeof currentWatermark>>) {
    return {
        id: row.id,
        status: row.status,
        source: row.source,
        name: row.name,
        quote: row.quote,
        approvedAt: row.approvedAt,
        createdAt: row.createdAt,
        product: row.product,
        media: row.media.map(({ publicId, ...m }) => ({
            ...m,
            ...mediaUrls({ kind: m.kind, publicId }, watermark),
        })),
    };
}

/** Newest first: what buyers sent waits on top of the list. */
export async function listReviews(status?: "PENDING" | "APPROVED") {
    await refreshConvertingVideos();
    const [rows, watermark] = await Promise.all([
        prisma.review.findMany({
            where: status ? { status } : {},
            select: reviewSelect,
            orderBy: [{ createdAt: "desc" }, { id: "asc" }],
            take: 200,
        }),
        currentWatermark(),
    ]);
    return rows.map((row) => toAdminReview(row, watermark));
}

/** Shown in the shop (approve) or taken down to wait again (unapprove). */
export async function setApproved(id: string, approved: boolean) {
    const result = await prisma.review.updateMany({
        where: { id },
        data: approved
            ? { status: "APPROVED", approvedAt: new Date() }
            : { status: "PENDING", approvedAt: null },
    });
    if (!result.count) throw errors.notFound();
    const row = await prisma.review.findUniqueOrThrow({ where: { id }, select: reviewSelect });
    return toAdminReview(row, await currentWatermark());
}

/** Gone for good, files included (Cloudinary deletes in the background). */
export async function deleteReview(id: string) {
    const row = await prisma.review.findUnique({
        where: { id },
        select: { media: { select: { kind: true, publicId: true } } },
    });
    if (!row) throw errors.notFound();
    await prisma.review.delete({ where: { id } });
    deleteFiles(row.media);
}
