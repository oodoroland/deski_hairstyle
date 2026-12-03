import { z } from "zod";
import { MAX_ORDER_TOTAL_KOBO } from "../orders/order-schemas.js";

export const PAYMENT_METHODS = ["CASH", "BANK_TRANSFER", "POS"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const ORDER_PAYMENT_STATUSES = ["UNPAID", "PARTIALLY_PAID", "PAID"] as const;
export type OrderPaymentStatus = (typeof ORDER_PAYMENT_STATUSES)[number];

/** Cash and POS are in hand when recorded; a transfer is pending until seen in the account. */
export const CONFIRMED_ON_RECORD: Record<PaymentMethod, boolean> = {
    CASH: true,
    POS: true,
    BANK_TRANSFER: false,
};

export const paymentCreateSchema = z.strictObject({
    method: z.enum(PAYMENT_METHODS, "Choose how the customer paid."),
    amountKobo: z
        .number("Enter the amount.")
        .int("Must be a whole number of kobo.")
        .min(1, "Enter the amount.")
        .max(MAX_ORDER_TOTAL_KOBO, "Amount is too high."),
    note: z.string().trim().max(200, "At most 200 characters.").default(""),
});
export type PaymentCreate = z.infer<typeof paymentCreateSchema>;

/** The order's payment status follows from what is confirmed; nothing else sets it. */
export function paymentStatusFor(paidKobo: number, totalKobo: number): OrderPaymentStatus {
    if (paidKobo === totalKobo) return "PAID";
    return paidKobo === 0 ? "UNPAID" : "PARTIALLY_PAID";
}
