import type { Prisma } from "../../generated/prisma/client.js";
import { errors } from "../../lib/errors.js";
import { formatNaira } from "../../lib/money.js";
import { prisma } from "../../lib/prisma.js";
import { orderDetailSelect, toOrderDetail } from "../orders/order-shapes.js";
import { CONFIRMED_ON_RECORD, paymentStatusFor, type PaymentCreate } from "./payment-schemas.js";

type Tx = Prisma.TransactionClient;
type LockedOrder = { id: string; number: string; status: string; totalKobo: number };

/**
 * Every payment change runs with its order row locked, so two changes to one
 * order happen one after the other and the totals always add up.
 */
async function withLockedOrder(
    orderId: string,
    change: (tx: Tx, order: LockedOrder) => Promise<void>,
) {
    const row = await prisma.$transaction(async (tx) => {
        const [order] = await tx.$queryRaw<LockedOrder[]>`
            SELECT "id", "number", "status"::text, "totalKobo" FROM "Order"
            WHERE "id" = ${orderId}::uuid FOR UPDATE`;
        if (!order) throw errors.notFound();
        await change(tx, order);
        await refreshPaid(tx, order);
        return tx.order.findUniqueOrThrow({ where: { id: orderId }, select: orderDetailSelect });
    });
    return toOrderDetail(row);
}

/** The one place paidKobo and paymentStatus are written: from the confirmed payments. */
async function refreshPaid(tx: Tx, order: LockedOrder) {
    const { _sum } = await tx.payment.aggregate({
        where: { orderId: order.id, status: "CONFIRMED" },
        _sum: { amountKobo: true },
    });
    const paidKobo = _sum.amountKobo ?? 0;
    await tx.order.update({
        where: { id: order.id },
        data: { paidKobo, paymentStatus: paymentStatusFor(paidKobo, order.totalKobo) },
    });
}

/**
 * Records money for an order. Payments (confirmed and pending) can never add up
 * to more than the total; a cancelled order takes no new payments.
 */
export function recordPayment(orderId: string, input: PaymentCreate) {
    return withLockedOrder(orderId, async (tx, order) => {
        if (order.status === "CANCELLED") {
            throw errors.conflict(`Order ${order.number} is cancelled and cannot take payments.`);
        }
        const { _sum } = await tx.payment.aggregate({
            where: { orderId, status: { in: ["PENDING", "CONFIRMED"] } },
            _sum: { amountKobo: true },
        });
        const leftKobo = order.totalKobo - (_sum.amountKobo ?? 0);
        if (input.amountKobo > leftKobo) {
            throw errors.conflict(
                leftKobo === 0
                    ? `Order ${order.number} is already fully paid.`
                    : `That is more than the ${formatNaira(leftKobo)} left to pay on order ${order.number}.`,
            );
        }
        const confirmed = CONFIRMED_ON_RECORD[input.method];
        await tx.payment.create({
            data: {
                orderId,
                method: input.method,
                amountKobo: input.amountKobo,
                note: input.note,
                status: confirmed ? "CONFIRMED" : "PENDING",
                confirmedAt: confirmed ? new Date() : null,
            },
        });
    });
}

async function paymentStatus(tx: Tx, orderId: string, paymentId: string) {
    const payment = await tx.payment.findFirst({
        where: { id: paymentId, orderId },
        select: { status: true },
    });
    if (!payment) throw errors.notFound();
    return payment.status;
}

/** The transfer is in the account. Confirming twice counts it once. */
export function confirmPayment(orderId: string, paymentId: string) {
    return withLockedOrder(orderId, async (tx) => {
        const { count } = await tx.payment.updateMany({
            where: { id: paymentId, orderId, status: "PENDING" },
            data: { status: "CONFIRMED", confirmedAt: new Date() },
        });
        if (count === 1) return;
        const status = await paymentStatus(tx, orderId, paymentId);
        if (status === "VOIDED") {
            throw errors.conflict("This payment was removed and cannot be confirmed.");
        }
    });
}

/** Recorded by mistake, or a transfer that never arrived. Kept in the history, no longer counted. */
export function voidPayment(orderId: string, paymentId: string) {
    return withLockedOrder(orderId, async (tx) => {
        const { count } = await tx.payment.updateMany({
            where: { id: paymentId, orderId, status: { in: ["PENDING", "CONFIRMED"] } },
            data: { status: "VOIDED", voidedAt: new Date() },
        });
        if (count === 0) await paymentStatus(tx, orderId, paymentId);
    });
}
