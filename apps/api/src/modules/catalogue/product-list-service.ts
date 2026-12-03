import { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";
import { LOW_STOCK_THRESHOLD } from "../inventory/inventory-schemas.js";
import { thumbUrl } from "../media/media-renditions.js";
import { coverId } from "../media/product-media-service.js";
import type { ProductListQuery, ProductStockStatus } from "./catalogue-schemas.js";

/**
 * Product-level stock = sum of onHand over active variants.
 * out: 0 · low: 1..LOW_STOCK_THRESHOLD · in: above it.
 */
export function stockStatus(onHand: number): ProductStockStatus {
    if (onHand === 0) return "out";
    return onHand <= LOW_STOCK_THRESHOLD ? "low" : "in";
}

/** LIKE pattern for a user's text: % and _ match literally. */
function containsPattern(text: string) {
    return `%${text.replace(/[\\%_]/g, "\\$&")}%`;
}

/** Products with their active stock, narrowed by search and category. */
function productStock({ q, categoryId }: Pick<ProductListQuery, "q" | "categoryId">) {
    const filters: Prisma.Sql[] = [];
    if (q) {
        const pattern = containsPattern(q);
        filters.push(Prisma.sql`(p.name ILIKE ${pattern} OR EXISTS (
            SELECT 1 FROM "ProductVariant" s WHERE s."productId" = p.id AND s.sku ILIKE ${pattern}))`);
    }
    if (categoryId) filters.push(Prisma.sql`p."categoryId" = ${categoryId}::uuid`);
    const where = filters.length
        ? Prisma.sql`WHERE ${Prisma.join(filters, " AND ")}`
        : Prisma.empty;

    return Prisma.sql`
        SELECT p.id, p.name, p."updatedAt",
               COALESCE(SUM(v."onHand") FILTER (WHERE v."isActive"), 0)::int AS on_hand
        FROM "Product" p
        LEFT JOIN "ProductVariant" v ON v."productId" = p.id
        ${where}
        GROUP BY p.id`;
}

function statusCondition(status: ProductStockStatus | undefined) {
    switch (status) {
        case "out":
            return Prisma.sql`WHERE on_hand = 0`;
        case "low":
            return Prisma.sql`WHERE on_hand BETWEEN 1 AND ${LOW_STOCK_THRESHOLD}`;
        case "in":
            return Prisma.sql`WHERE on_hand > ${LOW_STOCK_THRESHOLD}`;
        default:
            return Prisma.empty;
    }
}

const listSelect = {
    id: true,
    name: true,
    updatedAt: true,
    status: true,
    publishAt: true,
    category: { select: { id: true, name: true } },
    variants: {
        select: { sku: true, priceKobo: true, compareAtPriceKobo: true, isDefault: true },
    },
    media: {
        select: { id: true, kind: true, status: true, publicId: true },
        orderBy: { position: "asc" },
    },
} satisfies Prisma.ProductSelect;

/**
 * Filtering and sorting on summed stock happen in SQL (one query picks the page),
 * then Prisma loads the page's details. Sort keys always end with id for a stable order.
 */
export async function listProducts(query: ProductListQuery) {
    const { page, limit, sort, dir } = query;
    const base = productStock(query);
    const condition = statusCondition(query.status);
    const direction = dir === "asc" ? Prisma.sql`ASC` : Prisma.sql`DESC`;
    const orderBy =
        sort === "name"
            ? Prisma.sql`lower(name) ${direction}, id ${direction}`
            : Prisma.sql`"updatedAt" ${direction}, id ${direction}`;

    const [counted, pageRows] = await Promise.all([
        prisma.$queryRaw<{ total: number }[]>`
            SELECT count(*)::int AS total FROM (${base}) stock ${condition}`,
        prisma.$queryRaw<{ id: string; on_hand: number }[]>`
            SELECT id, on_hand FROM (${base}) stock ${condition}
            ORDER BY ${orderBy} LIMIT ${limit} OFFSET ${(page - 1) * limit}`,
    ]);

    const details = await prisma.product.findMany({
        where: { id: { in: pageRows.map((row) => row.id) } },
        select: listSelect,
    });
    const byId = new Map(details.map((product) => [product.id, product]));

    const items = pageRows.flatMap(({ id, on_hand }) => {
        const product = byId.get(id);
        if (!product) return []; // deleted between the two queries
        const { variants, media, ...rest } = product;
        const cover = media.find((item) => item.id === coverId(media));
        const defaultVariant = variants.find((v) => v.isDefault) ?? null;
        return [
            {
                ...rest,
                sku: defaultVariant?.sku ?? null,
                priceKobo: defaultVariant?.priceKobo ?? null,
                compareAtPriceKobo: defaultVariant?.compareAtPriceKobo ?? null,
                variantCount: variants.length,
                onHand: on_hand,
                stockStatus: stockStatus(on_hand),
                coverThumbUrl: cover ? thumbUrl(cover) : null,
            },
        ];
    });
    return { items, page, limit, total: counted[0]?.total ?? 0 };
}

/** Counts for the summary cards; independent of list filters. */
export async function productSummary() {
    const [row] = await prisma.$queryRaw<
        { total: number; in_stock: number; low_stock: number; out_of_stock: number }[]
    >`
        SELECT count(*)::int AS total,
               count(*) FILTER (WHERE on_hand > ${LOW_STOCK_THRESHOLD})::int AS in_stock,
               count(*) FILTER (WHERE on_hand BETWEEN 1 AND ${LOW_STOCK_THRESHOLD})::int AS low_stock,
               count(*) FILTER (WHERE on_hand = 0)::int AS out_of_stock
        FROM (${productStock({ q: "" })}) stock`;
    return {
        total: row?.total ?? 0,
        inStock: row?.in_stock ?? 0,
        lowStock: row?.low_stock ?? 0,
        outOfStock: row?.out_of_stock ?? 0,
        lowStockThreshold: LOW_STOCK_THRESHOLD,
    };
}
