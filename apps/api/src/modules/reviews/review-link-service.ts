import { createHash, randomBytes } from "node:crypto";
import { AppError, errors } from "../../lib/errors.js";
import { prisma } from "../../lib/prisma.js";
import { isUniqueViolation } from "../../lib/prisma-errors.js";
import { uploadSignature } from "../media/media-service.js";
import type { BuyerReviewInput } from "./review-schemas.js";
import { checkAll, deleteFiles, isReady } from "./review-service.js";

/** How long a buyer has to use the link (ADR-027). */
const LINK_DAYS = 30;
/** Upload signatures per link: three photos or a video, with room for retries. */
export const MAX_LINK_UPLOADS = 10;

const hashOf = (token: string) => createHash("sha256").update(token).digest("hex");

const reviewSent = () =>
    new AppError(409, "REVIEW_SENT", "A review has already been sent with this link.");
const linkExpired = () =>
    new AppError(410, "LINK_EXPIRED", "This review link has expired. Ask the shop for a new one.");

/**
 * A new review link for the order, replacing any earlier one (only its hash is
 * kept, so the token is shown once). Not for cancelled orders, nor for one
 * that already has its review.
 */
export async function createReviewLink(orderId: string, now = new Date()) {
    const order = await prisma.order.findUnique({
        where: { id: orderId },
        select: { status: true, review: { select: { id: true } } },
    });
    if (!order) throw errors.notFound();
    if (order.status === "CANCELLED") {
        throw errors.conflict("A cancelled order cannot get a review link.");
    }
    if (order.review) throw errors.conflict("This order already has its review.");

    const token = randomBytes(32).toString("base64url");
    const expiresAt = new Date(now.getTime() + LINK_DAYS * 86_400_000);
    const data = { tokenHash: hashOf(token), expiresAt, uploads: 0 };
    await prisma.reviewInvite.upsert({
        where: { orderId },
        create: { orderId, ...data },
        update: data,
    });
    return { token, expiresAt };
}

/** The open link behind a token, or why it cannot be used. */
async function openInvite(token: string, now: Date) {
    const invite = await prisma.reviewInvite.findUnique({
        where: { tokenHash: hashOf(token) },
        select: {
            id: true,
            expiresAt: true,
            order: {
                select: {
                    id: true,
                    status: true,
                    customerName: true,
                    review: { select: { id: true } },
                    items: {
                        select: {
                            variant: { select: { product: { select: { id: true, name: true } } } },
                        },
                        orderBy: { id: "asc" },
                        take: 1,
                    },
                },
            },
        },
    });
    if (!invite || invite.order.status === "CANCELLED") throw errors.notFound();
    if (invite.order.review) throw reviewSent();
    if (invite.expiresAt <= now) throw linkExpired();
    const product = invite.order.items[0]?.variant.product ?? null;
    return { ...invite, product };
}

/** What the buyer's page shows: their first name and the style they bought. */
export async function getReviewLink(token: string, now = new Date()) {
    const invite = await openInvite(token, now);
    return {
        firstName: invite.order.customerName.trim().split(/\s+/)[0] ?? "",
        style: invite.product ? { name: invite.product.name } : null,
        expiresAt: invite.expiresAt,
    };
}

/** An upload signature for the buyer's files; each link gets a few, never unlimited. */
export async function linkUploadSignature(
    token: string,
    purpose: "reviewImage" | "reviewVideo",
    now = new Date(),
) {
    const invite = await openInvite(token, now);
    const counted = await prisma.reviewInvite.updateMany({
        where: { id: invite.id, uploads: { lt: MAX_LINK_UPLOADS } },
        data: { uploads: { increment: 1 } },
    });
    if (!counted.count) {
        throw new AppError(
            429,
            "UPLOAD_LIMIT",
            "This link has reached its upload limit. Ask the shop for a new link.",
        );
    }
    return uploadSignature(purpose, now);
}

/** The buyer's review waits for the owner's approval; the link is then used up. */
export async function submitBuyerReview(token: string, input: BuyerReviewInput, now = new Date()) {
    const invite = await openInvite(token, now);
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
        await prisma.review.create({
            data: {
                status: "PENDING",
                source: "BUYER",
                name: input.name,
                quote: input.quote,
                orderId: invite.order.id,
                productId: invite.product?.id ?? null,
                media: { create: media },
            },
        });
    } catch (error) {
        deleteFiles(files);
        // Sent twice at once: the second finds the order already has its review.
        if (isUniqueViolation(error)) throw reviewSent();
        throw error;
    }
}
