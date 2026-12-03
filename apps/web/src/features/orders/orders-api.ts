import { apiRequest } from "@/lib/api-client";
import {
    customerListResponseSchema,
    customerResponseSchema,
    orderListResponseSchema,
    orderResponseSchema,
    type CustomerSort,
    type DeliveryMethod,
    type OrderSource,
    type OrderStatus,
} from "./order-schemas";
import type { NewPayment, OrderPaymentStatus } from "./payment-schemas";

const optionalSignal = (signal?: AbortSignal) => (signal ? { signal } : {});

export type OrderFilters = {
    page: number;
    q: string;
    status: OrderStatus | "";
    paymentStatus?: OrderPaymentStatus | "";
    /** One customer's orders, for their page. */
    customerId?: string;
};
export type CustomerFilters = {
    page: number;
    q: string;
    sort: CustomerSort;
    dir: "asc" | "desc";
};
/** Corrections from the customer page. Orders keep the details they were placed with. */
export type CustomerChanges = Partial<{
    name: string;
    phone: string;
    email: string | null;
    address: string;
}>;

/** Prices are never sent: the API reads them, so the order uses current prices. */
export type NewOrder = {
    customer: { name: string; phone: string; email: string };
    source: OrderSource;
    items: { variantId: string; quantity: number }[];
    deliveryMethod: DeliveryMethod;
    /** "" for pickup. */
    deliveryAddress: string;
    discountKobo: number;
    deliveryFeeKobo: number;
    note: string;
};

export function listOrders(
    { page, q, status, paymentStatus, customerId }: OrderFilters,
    signal?: AbortSignal,
) {
    const params = new URLSearchParams({ page: String(page), limit: "20" });
    if (q) params.set("q", q);
    if (status) params.set("status", status);
    if (paymentStatus) params.set("paymentStatus", paymentStatus);
    if (customerId) params.set("customerId", customerId);
    return apiRequest(`/admin/orders?${params}`, {
        schema: orderListResponseSchema,
        ...optionalSignal(signal),
    });
}

export function getOrder(id: string, signal?: AbortSignal) {
    return apiRequest(`/admin/orders/${id}`, {
        schema: orderResponseSchema,
        ...optionalSignal(signal),
    });
}

export function createOrder(order: NewOrder) {
    return apiRequest("/admin/orders", {
        method: "POST",
        json: order,
        schema: orderResponseSchema,
    });
}

export function completeOrder(id: string) {
    return apiRequest(`/admin/orders/${id}/complete`, {
        method: "POST",
        schema: orderResponseSchema,
    });
}

export function cancelOrder(id: string) {
    return apiRequest(`/admin/orders/${id}/cancel`, {
        method: "POST",
        schema: orderResponseSchema,
    });
}

export function recordPayment({ orderId, payment }: { orderId: string; payment: NewPayment }) {
    return apiRequest(`/admin/orders/${orderId}/payments`, {
        method: "POST",
        json: payment,
        schema: orderResponseSchema,
    });
}

type PaymentRef = { orderId: string; paymentId: string };

/** The transfer is in the account. */
export function confirmPayment({ orderId, paymentId }: PaymentRef) {
    return apiRequest(`/admin/orders/${orderId}/payments/${paymentId}/confirm`, {
        method: "POST",
        schema: orderResponseSchema,
    });
}

/** Recorded by mistake: kept in the history, no longer counted. */
export function voidPayment({ orderId, paymentId }: PaymentRef) {
    return apiRequest(`/admin/orders/${orderId}/payments/${paymentId}/void`, {
        method: "POST",
        schema: orderResponseSchema,
    });
}

export function listCustomers({ page, q, sort, dir }: CustomerFilters, signal?: AbortSignal) {
    const params = new URLSearchParams({ page: String(page), limit: "20", sort, dir });
    if (q) params.set("q", q);
    return apiRequest(`/admin/customers?${params}`, {
        schema: customerListResponseSchema,
        ...optionalSignal(signal),
    });
}

export function getCustomer(id: string, signal?: AbortSignal) {
    return apiRequest(`/admin/customers/${id}`, {
        schema: customerResponseSchema,
        ...optionalSignal(signal),
    });
}

export function updateCustomer(id: string, changes: CustomerChanges) {
    return apiRequest(`/admin/customers/${id}`, {
        method: "PATCH",
        json: changes,
        schema: customerResponseSchema,
    });
}
