"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/components/ui/toast";
import { catalogueKeys } from "@/features/catalogue/catalogue-queries";
import { inventoryKeys } from "@/features/inventory/inventory-keys";
import {
    cancelOrder,
    completeOrder,
    confirmPayment,
    recordPayment,
    voidPayment,
    createOrder,
    getCustomer,
    getOrder,
    listCustomers,
    updateCustomer,
    type CustomerChanges,
    listOrders,
    type CustomerFilters,
    type OrderFilters,
} from "./orders-api";
import {
    orderCancelled,
    orderCompleted,
    orderCreated,
    paymentConfirmed,
    paymentRecorded,
    paymentVoided,
} from "./order-messages";
import type { Order } from "./order-schemas";

export const orderKeys = {
    all: ["orders"] as const,
    list: (filters: OrderFilters) => [...orderKeys.all, "list", filters] as const,
    detail: (id: string) => [...orderKeys.all, "detail", id] as const,
    customers: (filters: CustomerFilters) => [...orderKeys.all, "customers", filters] as const,
    customer: (id: string) => [...orderKeys.all, "customer", id] as const,
};

export function useOrders(filters: OrderFilters) {
    return useQuery({
        queryKey: orderKeys.list(filters),
        queryFn: ({ signal }) => listOrders(filters, signal),
        placeholderData: keepPreviousData,
    });
}

export function useOrder(id: string) {
    return useQuery({
        queryKey: orderKeys.detail(id),
        queryFn: ({ signal }) => getOrder(id, signal),
    });
}

export function useCustomers(filters: CustomerFilters) {
    return useQuery({
        queryKey: orderKeys.customers(filters),
        queryFn: ({ signal }) => listCustomers(filters, signal),
        placeholderData: keepPreviousData,
    });
}

export function useCustomer(id: string) {
    return useQuery({
        queryKey: orderKeys.customer(id),
        queryFn: ({ signal }) => getCustomer(id, signal),
    });
}

/** Saves corrections and refreshes every customer view; toast names the customer. */
export function useUpdateCustomer(id: string) {
    const queryClient = useQueryClient();
    const toast = useToast();
    return useMutation({
        mutationFn: (changes: CustomerChanges) => updateCustomer(id, changes),
        onSuccess: ({ customer }) => {
            toast.success("Customer saved", `${customer.name}'s details are up to date.`);
            return queryClient.invalidateQueries({ queryKey: orderKeys.all });
        },
    });
}

/**
 * A saved customer with this phone number, once enough digits are typed.
 * "0803 123 4567" and "+234 803…" both match +2348031234567.
 */
export function useCustomerByPhone(phone: string) {
    const digits = phone.replace(/\D/g, "").replace(/^0/, "").replace(/^234/, "");
    const filters = { page: 1, q: digits, sort: "name" as const, dir: "asc" as const };
    return useQuery({
        queryKey: orderKeys.customers(filters),
        queryFn: ({ signal }) => listCustomers(filters, signal),
        enabled: digits.length >= 10,
        select: (data) => data.items.find((customer) => customer.phone.endsWith(digits)) ?? null,
    });
}

/**
 * Orders hold and move stock, so stock and product lists refresh with them.
 * Every success shows a toast naming the order.
 */
function useOrderMutation<TArg>(
    mutationFn: (arg: TArg) => Promise<{ order: Order }>,
    message: (order: Order) => { title: string; description?: string },
) {
    const queryClient = useQueryClient();
    const toast = useToast();
    return useMutation({
        mutationFn: (arg: TArg) => mutationFn(arg),
        onSuccess: ({ order }) => {
            const { title, description } = message(order);
            toast.success(title, description);
            return Promise.all([
                queryClient.invalidateQueries({ queryKey: orderKeys.all }),
                queryClient.invalidateQueries({ queryKey: inventoryKeys.all }),
                queryClient.invalidateQueries({ queryKey: catalogueKeys.all }),
            ]);
        },
    });
}

export const useCreateOrder = () => useOrderMutation(createOrder, orderCreated);
export const useCompleteOrder = () => useOrderMutation(completeOrder, orderCompleted);
export const useCancelOrder = () => useOrderMutation(cancelOrder, orderCancelled);
export const useRecordPayment = () => useOrderMutation(recordPayment, paymentRecorded);
export const useConfirmPayment = () => useOrderMutation(confirmPayment, paymentConfirmed);
export const useVoidPayment = () => useOrderMutation(voidPayment, paymentVoided);
