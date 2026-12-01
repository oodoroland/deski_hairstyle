import type { InventoryReason, Prisma } from "../../generated/prisma/client.js";
import { errors } from "../../lib/errors.js";
import { prisma } from "../../lib/prisma.js";
import type {
    AdjustInput,
    MovementListQuery,
    RestockInput,
    StockListQuery,
} from "./inventory-schemas.js";
import { LOW_STOCK_THRESHOLD } from "./inventory-schemas.js";

const movementSelect = {
    id: true,
    delta: true,
    reason: true,
    note: true,
    onHandAfter: true,
    createdAt: true,
} satisfies Prisma.InventoryMovementSelect;

type StockChange = { variantId: string; delta: number; reason: InventoryReason; note: string };

/**
 * The only way onHand changes. One conditional UPDATE (atomic under concurrency,
 * never below zero) plus its movement row, in the caller's transaction.
 * Other modules call this with their own `tx` (ADR-016).
 */
export async function changeStock(tx: Prisma.TransactionClient, change: StockChange) {
    const { count } = await tx.productVariant.updateMany({
        where: { id: change.variantId, onHand: { gte: -Math.min(change.delta, 0) } },
        data: { onHand: { increment: change.delta } },
    });
    const variant = await tx.productVariant.findUnique({
        where: { id: change.variantId },
        select: { onHand: true },
    });
    if (!variant) throw errors.notFound();
    if (count === 0) {
        throw errors.conflict(`Not enough stock: ${variant.onHand} on hand.`);
    }

    const movement = await tx.inventoryMovement.create({
        data: { ...change, onHandAfter: variant.onHand },
        select: movementSelect,
    });
    return { variantId: change.variantId, onHand: variant.onHand, movement };
}

export function restock(variantId: string, { quantity, note }: RestockInput) {
    return prisma.$transaction((tx) =>
        changeStock(tx, { variantId, delta: quantity, reason: "RESTOCK", note }),
    );
}

export function adjust(variantId: string, { delta, note }: AdjustInput) {
    return prisma.$transaction((tx) =>
        changeStock(tx, { variantId, delta, reason: "ADJUSTMENT", note }),
    );
}

export async function listStock({ page, limit, q, low }: StockListQuery) {
    const where: Prisma.ProductVariantWhereInput = {
        ...(q
            ? {
                  OR: [
                      { product: { name: { contains: q, mode: "insensitive" } } },
                      { sku: { contains: q, mode: "insensitive" } },
                  ],
              }
            : {}),
        ...(low ? { isActive: true, onHand: { lte: LOW_STOCK_THRESHOLD } } : {}),
    };
    const [total, rows] = await prisma.$transaction([
        prisma.productVariant.count({ where }),
        prisma.productVariant.findMany({
            where,
            select: {
                id: true,
                sku: true,
                options: true,
                onHand: true,
                isActive: true,
                product: { select: { id: true, name: true } },
            },
            orderBy: [{ product: { name: "asc" } }, { createdAt: "asc" }, { id: "asc" }],
            skip: (page - 1) * limit,
            take: limit,
        }),
    ]);

    const items = rows.map(({ id, product, ...variant }) => ({
        variantId: id,
        productId: product.id,
        productName: product.name,
        ...variant,
        isLow: variant.isActive && variant.onHand <= LOW_STOCK_THRESHOLD,
    }));
    return { items, page, limit, total, lowStockThreshold: LOW_STOCK_THRESHOLD };
}

export async function listMovements(variantId: string, { page, limit }: MovementListQuery) {
    const exists = await prisma.productVariant.findUnique({
        where: { id: variantId },
        select: { id: true },
    });
    if (!exists) throw errors.notFound();

    const where = { variantId };
    const [total, items] = await prisma.$transaction([
        prisma.inventoryMovement.count({ where }),
        prisma.inventoryMovement.findMany({
            where,
            select: movementSelect,
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            skip: (page - 1) * limit,
            take: limit,
        }),
    ]);
    return { items, page, limit, total };
}

/** Stock entered when a variant is created, recorded as its first restock. Returns onHand. */
export async function recordOpeningStock(
    tx: Prisma.TransactionClient,
    variantId: string,
    quantity: number,
): Promise<number> {
    if (quantity === 0) return 0;
    const result = await changeStock(tx, {
        variantId,
        delta: quantity,
        reason: "RESTOCK",
        note: "Opening stock",
    });
    return result.onHand;
}
