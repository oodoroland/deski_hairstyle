import type { Prisma } from "../../generated/prisma/client.js";
import type { ProductLook } from "../catalogue/catalogue-schemas.js";
import { prisma } from "../../lib/prisma.js";
import { mediaContext } from "./storefront-service.js";
import { cardSelect, showroomProduct, toStyleCard } from "./storefront-shapes.js";

export const COLLECTIONS = ["best-sellers", "new-arrivals", "in-stock", "under-100k"] as const;
export type Collection = (typeof COLLECTIONS)[number];
/** In addresses the shop sections are lower case: ?look=everyday. */
export const LOOK_SLUGS = ["everyday", "occasion", "glueless"] as const;
export type LookSlug = (typeof LOOK_SLUGS)[number];
export const lookOf = (slug: LookSlug) => slug.toUpperCase() as ProductLook;

export type StyleFilter = { collection?: Collection; category?: string; look?: LookSlug };

/** The whole showroom fits in one answer; a shop with more styles than this needs paging. */
const LIST_LIMIT = 100;
/** Best sellers and new arrivals are short, picked lists. */
const COLLECTION_LIMIT = 12;
const SHORT_LISTS: readonly Collection[] = ["best-sellers", "new-arrivals"];
const UNDER_PRICE_KOBO = 10_000_000;
const BEST_SELLER_DAYS = 90;

const newestFirst = [
    { createdAt: "desc" },
    { id: "asc" },
] satisfies Prisma.ProductOrderByWithRelationInput[];

/**
 * The styles in the showroom's strip, for one filter at a time: all of them,
 * a collection, a category or a shop section (look). Best sellers keep their sales order; the rest
 * are newest first, with the styles that have photos or videos ahead.
 */
export async function listStyles(filter: StyleFilter, now = new Date()) {
    const ctx = await mediaContext();
    const rows =
        filter.collection === "best-sellers"
            ? await bestSellers(now)
            : withMediaFirst(
                  await prisma.product.findMany({
                      where: listWhere(filter, now),
                      select: cardSelect,
                      orderBy: newestFirst,
                      take:
                          filter.collection && SHORT_LISTS.includes(filter.collection)
                              ? COLLECTION_LIMIT
                              : LIST_LIMIT,
                  }),
              );
    return rows.map((row) => toStyleCard(row, ctx));
}

/** A style without photos still sells, but should not lead the strip. Stable sort. */
function withMediaFirst<T extends { media: unknown[] }>(rows: T[]): T[] {
    return rows.sort((a, b) => Number(!a.media.length) - Number(!b.media.length));
}

function listWhere(filter: StyleFilter, now: Date): Prisma.ProductWhereInput {
    const where = showroomProduct(now);
    if (filter.category) where.category = { slug: filter.category };
    if (filter.look) where.looks = { has: lookOf(filter.look) };
    if (filter.collection === "under-100k") {
        where.variants = { some: { isActive: true, priceKobo: { lte: UNDER_PRICE_KOBO } } };
    }
    if (filter.collection === "in-stock") {
        // More on hand than already promised to open orders.
        where.variants = {
            some: { isActive: true, onHand: { gt: prisma.productVariant.fields.reserved } },
        };
    }
    return where;
}

/** The most pieces sold in completed orders over the last 90 days. */
async function bestSellers(now: Date) {
    const since = new Date(now.getTime() - BEST_SELLER_DAYS * 86_400_000);
    // Ranked before visibility is checked, so take spare in case some are hidden.
    const ranked = await prisma.$queryRaw<{ id: string }[]>`
        SELECT v."productId" AS id
        FROM "OrderItem" i
        JOIN "Order" o ON o."id" = i."orderId"
        JOIN "ProductVariant" v ON v."id" = i."variantId"
        WHERE o."status" = 'COMPLETED' AND o."completedAt" >= ${since}
        GROUP BY v."productId"
        ORDER BY SUM(i."quantity") DESC, v."productId"
        LIMIT ${COLLECTION_LIMIT * 3}`;
    if (!ranked.length) return [];
    const ids = ranked.map((row) => row.id);
    const rows = await prisma.product.findMany({
        where: { id: { in: ids }, ...showroomProduct(now) },
        select: cardSelect,
    });
    const rank = new Map(ids.map((id, index) => [id, index]));
    return rows.sort((a, b) => rank.get(a.id)! - rank.get(b.id)!).slice(0, COLLECTION_LIMIT);
}
