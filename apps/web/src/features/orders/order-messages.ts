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

const balanceText = (order: Order) =>
    order.balanceKobo === 0
        ? "The order is fully paid."
        : `${formatNaira(order.balanceKobo)} still to pay.`;

export const paymentRecorded = (order: Order) => {
    const latest = order.payments.at(-1);
    return latest?.status === "PENDING"
        ? {
              title: "Transfer recorded",
              description: "Confirm it once the money shows in the account.",
          }
        : { title: "Payment recorded", description: balanceText(order) };
};

export const paymentConfirmed = (order: Order) => ({
    title: "Transfer confirmed",
    description: balanceText(order),
});

export const paymentVoided = (order: Order) => ({
    title: "Payment removed",
    description: balanceText(order),
});
