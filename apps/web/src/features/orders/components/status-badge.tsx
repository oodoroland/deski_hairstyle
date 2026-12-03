import { STATUS_LABELS, type OrderStatus } from "../order-schemas";
import { PAYMENT_STATUS_LABELS, type OrderPaymentStatus } from "../payment-schemas";
import styles from "./order-badges.module.css";

/** Pending (amber, needs action), Completed (green), Cancelled (grey). */
export function StatusBadge({ status }: { status: OrderStatus }) {
    return (
        <span className={styles.badge} data-status={status}>
            {STATUS_LABELS[status]}
        </span>
    );
}

/** A cancelled order owes nothing, so it shows a payment badge only if money was paid. */
export function showsPaymentBadge(order: { status: OrderStatus; paidKobo: number }): boolean {
    return order.status !== "CANCELLED" || order.paidKobo > 0;
}

/** Paid (green), Part-paid (amber), Unpaid (red). */
export function PaymentBadge({ status }: { status: OrderPaymentStatus }) {
    return (
        <span className={styles.badge} data-payment={status}>
            {PAYMENT_STATUS_LABELS[status]}
        </span>
    );
}
