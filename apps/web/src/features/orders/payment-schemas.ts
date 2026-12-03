import { z } from "zod";

/**
 * Web-side payment shapes. The API owns the rules (apps/api payment-schemas.ts).
 * Update in the same PR as any API shape change (ADR-008).
 */

export const PAYMENT_METHODS = ["CASH", "BANK_TRANSFER", "POS"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
    CASH: "Cash",
    BANK_TRANSFER: "Transfer",
    POS: "POS",
};

export const ORDER_PAYMENT_STATUSES = ["UNPAID", "PARTIALLY_PAID", "PAID"] as const;
export type OrderPaymentStatus = (typeof ORDER_PAYMENT_STATUSES)[number];

export const PAYMENT_STATUS_LABELS: Record<OrderPaymentStatus, string> = {
    UNPAID: "Unpaid",
    PARTIALLY_PAID: "Part-paid",
    PAID: "Paid",
};

export const paymentSchema = z.object({
    id: z.string(),
    method: z.enum(PAYMENT_METHODS),
    /** PENDING: a transfer not yet seen in the account. VOIDED: removed, kept for history. */
    status: z.enum(["PENDING", "CONFIRMED", "VOIDED"]),
    amountKobo: z.number(),
    note: z.string(),
    confirmedAt: z.string().nullable(),
    voidedAt: z.string().nullable(),
    createdAt: z.string(),
});
export type Payment = z.infer<typeof paymentSchema>;

export type NewPayment = { method: PaymentMethod; amountKobo: number; note: string };
