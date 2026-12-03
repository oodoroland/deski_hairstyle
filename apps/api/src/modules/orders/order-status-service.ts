import type { Prisma } from "../../generated/prisma/client.js";
import { errors } from "../../lib/errors.js";
import { prisma } from "../../lib/prisma.js";
import type { OrderStatus } from "./order-schemas.js";
import { orderDetailSelect, toOrderDetail } from "./order-shapes.js";

type Target = Exclude<OrderStatus, "PENDING">;

/** Every allowed move, in one place: only a pending order can be completed or cancelled. */
const ALLOWED_FROM: Record<Target, OrderStatus[]> = {
    COMPLETED: ["PENDING"],
    CANCELLED: ["PENDING"],
};

const VERB: Record<Target, string> = { COMPLETED: "completed", CANCELLED: "cancelled" };

type Item = { variantId: string; quantity: number };

/** Completing: the held units leave the shelf, recorded as a SALE in stock history. */
async function sell(tx: Prisma.TransactionClient, orderId: string, number: string, item: Item) {
    const [row] = await tx.$queryRaw<{ onHand: number }[]>`
        UPDATE "ProductVariant"
        SET "onHand" = "onHand" - ${item.quantity}, "reserved" = "reserved" - ${item.quantity}
        WHERE "id" = ${item.variantId}::uuid AND "reserved" >= ${item.quantity}
        RETURNING "onHand"`;
    // The order held these units; anything else means the data is inconsistent.
    if (!row) throw new Error(`Order ${number}: held stock missing for ${item.variantId}.`);
    await tx.inventoryMovement.create({
        data: {
            variantId: item.variantId,
            delta: -item.quantity,
            reason: "SALE",
            note: `Order ${number}`,
            onHandAfter: row.onHand,
            orderId,
        },
    });
}

/** Cancelling: the held units are free to sell again. */
async function release(tx: Prisma.TransactionClient, number: string, item: Item) {
    const released = await tx.$executeRaw`
        UPDATE "ProductVariant" SET "reserved" = "reserved" - ${item.quantity}
        WHERE "id" = ${item.variantId}::uuid AND "reserved" >= ${item.quantity}`;
    if (released !== 1)
        throw new Error(`Order ${number}: held stock missing for ${item.variantId}.`);
}

/**
 * Moves an order and its stock together. The status check is in the UPDATE's
 * WHERE, so of two simultaneous requests only one moves stock. Repeating the
 * same move is a no-op (returns the order); any other move is a 409.
 */
async function moveOrder(id: string, to: Target) {
    const row = await prisma.$transaction(async (tx) => {
        const now = new Date();
        const { count } = await tx.order.updateMany({
            where: { id, status: { in: ALLOWED_FROM[to] } },
            data: {
                status: to,
                ...(to === "COMPLETED" ? { completedAt: now } : { cancelledAt: now }),
            },
        });
        const order = await tx.order.findUnique({ where: { id }, select: orderDetailSelect });
        if (!order) throw errors.notFound();
        if (count === 0) {
            if (order.status === to) return order;
            throw errors.conflict(
                `Order ${order.number} is ${VERB[order.status as Target]} and cannot be ${VERB[to]}.`,
            );
        }

        // Same row order as when the stock was held, so concurrent orders never deadlock.
        const items = [...order.items].sort((a, b) => a.variantId.localeCompare(b.variantId));
        for (const item of items) {
            if (to === "COMPLETED") await sell(tx, id, order.number, item);
            else await release(tx, order.number, item);
        }
        return order;
    });
    return toOrderDetail(row);
}

export const completeOrder = (id: string) => moveOrder(id, "COMPLETED");
export const cancelOrder = (id: string) => moveOrder(id, "CANCELLED");
