import { getResource } from "../../lib/cloudinary-admin.js";
import { refreshShop } from "../../lib/shop-cache.js";
import { prisma } from "../../lib/prisma.js";
import { currentWatermark, renditions } from "../media/media-renditions.js";

/**
 * A review video Cloudinary says is converted (its notification): checked with
 * Cloudinary, then marked ready. Unknown or ready files are ignored, so
 * repeated notifications are harmless.
 */
export async function markReviewVideoReady(publicId: string): Promise<boolean> {
    const row = await prisma.reviewMedia.findUnique({
        where: { publicId },
        select: { id: true, status: true },
    });
    if (!row || row.status === "READY") return false;
    const stream = renditions.videoStream(await currentWatermark());
    const details = await getResource("video", publicId);
    if (!details?.derived.includes(stream)) return false;
    await prisma.reviewMedia.update({ where: { id: row.id }, data: { status: "READY" } });
    // Can happen on a webhook or a dashboard read, which the admin change hook does not see.
    void refreshShop();
    return true;
}

/**
 * Videos still converting, checked with Cloudinary when the dashboard lists
 * reviews: where no notification can arrive (local development), asking again
 * is how a video becomes ready.
 */
export async function refreshConvertingVideos(): Promise<void> {
    const converting = await prisma.reviewMedia.findMany({
        where: { status: "PROCESSING" },
        select: { publicId: true },
        take: 20,
    });
    for (const { publicId } of converting) {
        await markReviewVideoReady(publicId).catch(() => false);
    }
}
