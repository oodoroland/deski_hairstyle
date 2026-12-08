import { prisma } from "../../lib/prisma.js";
import { cardUrl, mediaUrls } from "../media/media-renditions.js";
import { mediaContext } from "../storefront/storefront-service.js";

/** The most the reviews page shows; the home row asks for fewer. */
export const MAX_PUBLIC_REVIEWS = 60;

/**
 * Approved reviews whose files are all ready to show, newest approval first;
 * only those of one style when `styleSlug` is given. Without Cloudinary the
 * shop cannot show their files, so it shows none.
 */
export async function listPublicReviews({
    limit,
    styleSlug,
}: {
    limit: number;
    styleSlug?: string;
}) {
    const ctx = await mediaContext();
    const { config } = ctx;
    if (!config) return [];
    const rows = await prisma.review.findMany({
        where: {
            status: "APPROVED",
            media: { every: { status: "READY" }, some: {} },
            ...(styleSlug && { product: { slug: styleSlug } }),
        },
        select: {
            id: true,
            name: true,
            quote: true,
            product: { select: { name: true, slug: true, status: true } },
            media: {
                select: { kind: true, publicId: true, width: true, height: true },
                orderBy: { position: "asc" },
            },
        },
        orderBy: [{ approvedAt: "desc" }, { id: "asc" }],
        take: Math.min(limit, MAX_PUBLIC_REVIEWS),
    });
    return rows.map((row) => ({
        id: row.id,
        name: row.name,
        quote: row.quote,
        // A link only to a style the shop still shows.
        style:
            row.product?.status === "PUBLISHED"
                ? { name: row.product.name, slug: row.product.slug }
                : null,
        media: row.media.map((m) => {
            const urls = mediaUrls(m, ctx.watermark, config);
            return {
                kind: m.kind,
                url: urls.url,
                posterUrl: urls.posterUrl,
                cardUrl: cardUrl(m, ctx.watermark, config),
                width: m.width,
                height: m.height,
            };
        }),
    }));
}
