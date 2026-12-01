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
} satisfies Prisma.OrderSelect;

type OrderRow = Prisma.OrderGetPayload<{ select: typeof orderDetailSelect }>;

export function toOrderDetail({ items, ...order }: OrderRow) {
    return {
        ...order,
        items: items.map(({ variant, ...item }) => ({
            ...item,
            productId: variant.productId,
            lineTotalKobo: item.unitPriceKobo * item.quantity,
        })),
    };
}

/** "Length: 16\" · Texture: Straight", or "Standard" for a single-version product. */
export function variantLabel(options: { name: string; value: string }[]): string {
    return options.length ? options.map((o) => `${o.name}: ${o.value}`).join(" · ") : "Standard";
}
