import { z } from "zod";
import { ORDER_PAYMENT_STATUSES, paymentSchema } from "./payment-schemas";

/**
 * Web-side order shapes. The API owns the rules (apps/api order-schemas.ts).
 * Update in the same PR as any API shape change (ADR-008).
 */

export const ORDER_SOURCES = [
    "WHATSAPP",
    "INSTAGRAM",
    "TIKTOK",
    "PHONE",
    "WALK_IN",
    "OTHER",
] as const;
export type OrderSource = (typeof ORDER_SOURCES)[number];

export const SOURCE_LABELS: Record<OrderSource, string> = {
    WHATSAPP: "WhatsApp",
    INSTAGRAM: "Instagram",
    TIKTOK: "TikTok",
    PHONE: "Phone call",
    WALK_IN: "Walk-in",
    OTHER: "Other",
};

export const DELIVERY_METHODS = ["PICKUP", "DELIVERY"] as const;
export type DeliveryMethod = (typeof DELIVERY_METHODS)[number];

export const DELIVERY_LABELS: Record<DeliveryMethod, string> = {
    PICKUP: "Pickup",
    DELIVERY: "Delivery",
};

export const ORDER_STATUSES = ["PENDING", "COMPLETED", "CANCELLED"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const STATUS_LABELS: Record<OrderStatus, string> = {
    PENDING: "Pending",
    COMPLETED: "Completed",
    CANCELLED: "Cancelled",
};

/** Mirrors the API caps for early feedback. */
export const MAX_ITEM_QUANTITY = 100;

const orderItemSchema = z.object({
    id: z.string(),
    variantId: z.string(),
    productId: z.string(),
    productName: z.string(),
    variantLabel: z.string(),
    sku: z.string(),
    unitPriceKobo: z.number(),
    quantity: z.number(),
    lineTotalKobo: z.number(),
});

export const orderSchema = z.object({
    id: z.string(),
    number: z.string(),
    source: z.enum(ORDER_SOURCES),
    status: z.enum(ORDER_STATUSES),
    customerName: z.string(),
    customerPhone: z.string(),
    customerEmail: z.string().nullable(),
    deliveryMethod: z.enum(DELIVERY_METHODS),
    deliveryAddress: z.string(),
    subtotalKobo: z.number(),
    discountKobo: z.number(),
    deliveryFeeKobo: z.number(),
    totalKobo: z.number(),
    /** Confirmed payments only. */
    paidKobo: z.number(),
    /** Total minus paid. Transfers waiting to be confirmed are in pendingKobo. */
    balanceKobo: z.number(),
    pendingKobo: z.number(),
    paymentStatus: z.enum(ORDER_PAYMENT_STATUSES),
    payments: z.array(paymentSchema),
    note: z.string(),
    createdAt: z.string(),
    completedAt: z.string().nullable(),
    cancelledAt: z.string().nullable(),
    items: z.array(orderItemSchema),
});
export type Order = z.infer<typeof orderSchema>;

export const orderResponseSchema = z.object({ order: orderSchema });

/** One line in an order list (Orders page, a customer's page, the overview). */
export const orderRowSchema = z.object({
    id: z.string(),
    number: z.string(),
    source: z.enum(ORDER_SOURCES),
    status: z.enum(ORDER_STATUSES),
    paymentStatus: z.enum(ORDER_PAYMENT_STATUSES),
    customerName: z.string(),
    customerPhone: z.string(),
    totalKobo: z.number(),
    paidKobo: z.number(),
    itemCount: z.number(),
    createdAt: z.string(),
});
export type OrderRow = z.infer<typeof orderRowSchema>;

export const orderListResponseSchema = z.object({
    items: z.array(orderRowSchema),
    page: z.number(),
    limit: z.number(),
    total: z.number(),
});
export type OrderList = z.infer<typeof orderListResponseSchema>;

const customerSchema = z.object({
    id: z.string(),
    name: z.string(),
    phone: z.string(),
    email: z.string().nullable(),
    /** Latest delivery address; "" when they have only picked up. */
    address: z.string(),
    /** Pending and completed orders; cancelled ones are counted apart. */
    orderCount: z.number(),
    cancelledCount: z.number(),
    /** Completed orders only. */
    totalSpentKobo: z.number(),
    lastOrderAt: z.string().nullable(),
    createdAt: z.string(),
    isRepeat: z.boolean(),
    isVip: z.boolean(),
});
export type Customer = z.infer<typeof customerSchema>;

export const customerResponseSchema = z.object({ customer: customerSchema });

export const customerListResponseSchema = z.object({
    items: z.array(customerSchema),
    page: z.number(),
    limit: z.number(),
    total: z.number(),
});
export type CustomerList = z.infer<typeof customerListResponseSchema>;

export const CUSTOMER_SORTS = ["name", "orders", "spent", "lastOrder"] as const;
export type CustomerSort = (typeof CUSTOMER_SORTS)[number];

/** "+2348031234567" shown as "+234 803 123 4567"; other countries as stored. */
export function formatPhone(e164: string): string {
    const nigerian = /^\+234(\d{3})(\d{3})(\d{4})$/.exec(e164);
    return nigerian ? `+234 ${nigerian[1]} ${nigerian[2]} ${nigerian[3]}` : e164;
}

/** wa.me link for a phone number, to message the customer in one tap. */
export function whatsAppLink(e164: string): string {
    return `https://wa.me/${e164.replace(/^\+/, "")}`;
}
