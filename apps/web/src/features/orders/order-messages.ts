import { formatNaira } from "@/lib/money";
import type { Order } from "./order-schemas";

/** What a toast says after an order change. Kept here so wording is easy to find and change. */
export const orderCreated = (order: Order) => ({
    title: `Order ${order.number} recorded`,
    description: `${order.customerName}, ${formatNaira(order.totalKobo)}. The items are held for this order.`,
});

export const orderCompleted = (order: Order) => ({
    title: `Order ${order.number} completed`,
    description: "The items have been taken off the shelf.",
});

export const orderCancelled = (order: Order) => ({
    title: `Order ${order.number} cancelled`,
    description: "The held items are back on sale.",
});
