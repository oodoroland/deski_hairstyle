import type { Prisma } from "../../generated/prisma/client.js";

/** What the dashboard shows for one order: totals, the customer as recorded, and its lines. */
export const orderDetailSelect = {
    id: true,
    number: true,
    source: true,
    status: true,
    customerId: true,
    customerName: true,
    customerPhone: true,
    customerEmail: true,
    deliveryMethod: true,
    deliveryAddress: true,
    subtotalKobo: true,
    discountKobo: true,
    deliveryFeeKobo: true,
    totalKobo: true,
    paidKobo: true,
    paymentStatus: true,
    note: true,
    createdAt: true,
    completedAt: true,
    cancelledAt: true,
    items: {
        select: {
            id: true,
            variantId: true,
            productName: true,
            variantLabel: true,
            sku: true,
            unitPriceKobo: true,
            quantity: true,
            variant: { select: { productId: true } },
        },
        orderBy: [{ productName: "asc" }, { variantLabel: "asc" }],
    },
    payments: {
        select: {
            id: true,
            method: true,
            status: true,
            amountKobo: true,
            note: true,
            confirmedAt: true,
            voidedAt: true,
            createdAt: true,
        },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    },
} satisfies Prisma.OrderSelect;

type OrderRow = Prisma.OrderGetPayload<{ select: typeof orderDetailSelect }>;

/** Adds what the order page needs: line totals, money still owed, transfers waiting. */
export function toOrderDetail({ items, ...order }: OrderRow) {
    const pendingKobo = order.payments
        .filter((payment) => payment.status === "PENDING")
        .reduce((sum, payment) => sum + payment.amountKobo, 0);
    return {
        ...order,
        balanceKobo: order.totalKobo - order.paidKobo,
        pendingKobo,
        items: items.map(({ variant, ...item }) => ({
            ...item,
            productId: variant.productId,
            lineTotalKobo: item.unitPriceKobo * item.quantity,
        })),
    };
}

/** One line in an order list (Orders page, a customer's page, the overview). */
export const orderRowSelect = {
    id: true,
    number: true,
    source: true,
    status: true,
    paymentStatus: true,
    customerName: true,
    customerPhone: true,
    totalKobo: true,
    paidKobo: true,
    createdAt: true,
    _count: { select: { items: true } },
} satisfies Prisma.OrderSelect;

type OrderListRow = Prisma.OrderGetPayload<{ select: typeof orderRowSelect }>;

export function toOrderRow({ _count, ...order }: OrderListRow) {
    return { ...order, itemCount: _count.items };
}

/** "Length: 16\" · Texture: Straight", or "Standard" for a single-version product. */
export function variantLabel(options: { name: string; value: string }[]): string {
    return options.length ? options.map((o) => `${o.name}: ${o.value}`).join(" · ") : "Standard";
}
