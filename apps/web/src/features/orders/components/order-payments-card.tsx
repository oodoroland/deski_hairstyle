"use client";

import { useState } from "react";
import { Banknote, CreditCard, Landmark, Plus, Wallet, type LucideIcon } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { errorMessage } from "@/lib/api-error";
import { formatDateTime } from "@/lib/format-date";
import { formatNaira } from "@/lib/money";
import { useConfirmPayment, useVoidPayment } from "../order-queries";
import type { Order } from "../order-schemas";
import { PAYMENT_METHOD_LABELS, type Payment, type PaymentMethod } from "../payment-schemas";
import { PaymentForm } from "./payment-form";
import { PaymentBadge } from "./status-badge";
import styles from "./payments.module.css";

const METHOD_ICONS: Record<PaymentMethod, LucideIcon> = {
    CASH: Banknote,
    BANK_TRANSFER: Landmark,
    POS: CreditCard,
};

/** What has been paid, what is still owed, and every payment, with the one action each needs. */
export function OrderPaymentsCard({ order }: { order: Order }) {
    const [isRecording, setIsRecording] = useState(false);
    const confirm = useConfirmPayment();
    const remove = useVoidPayment();
    const confirmDialog = useConfirm();
    const failed = confirm.error ?? remove.error;
    const leftKobo = order.balanceKobo - order.pendingKobo;
    const canRecord = order.status !== "CANCELLED" && leftKobo > 0;
    const paidPercent = order.totalKobo ? (order.paidKobo / order.totalKobo) * 100 : 100;
    const ref = (payment: Payment) => ({ orderId: order.id, paymentId: payment.id });

    async function handleRemove(payment: Payment) {
        const method = PAYMENT_METHOD_LABELS[payment.method].toLowerCase();
        const confirmed = await confirmDialog({
            title: "Remove this payment?",
            message: `The ${formatNaira(payment.amountKobo)} ${method} payment stays in the history but no longer counts towards the order.`,
            confirmLabel: "Remove payment",
            tone: "danger",
        });
        if (confirmed) remove.mutate(ref(payment));
    }

    return (
        <section className={styles.card} aria-labelledby="order-payments-title">
            <h2 id="order-payments-title" className={styles.cardHeader}>
                <Wallet size={20} aria-hidden /> Payments
                <span className={styles.headerBadge}>
                    <PaymentBadge status={order.paymentStatus} />
                </span>
            </h2>
            <div className={styles.body}>
                {failed && <Alert>{errorMessage(failed)}</Alert>}
                <dl className={styles.sums}>
                    <div>
                        <dt>Order total</dt>
                        <dd>{formatNaira(order.totalKobo)}</dd>
                    </div>
                    <div>
                        <dt>Paid</dt>
                        <dd className={styles.paid}>{formatNaira(order.paidKobo)}</dd>
                    </div>
                    {order.pendingKobo > 0 && (
                        <div>
                            <dt>Waiting to confirm</dt>
                            <dd className={styles.pending}>{formatNaira(order.pendingKobo)}</dd>
                        </div>
                    )}
                </dl>
                <div
                    className={styles.progress}
                    role="progressbar"
                    aria-label="Paid so far"
                    aria-valuenow={Math.round(paidPercent)}
                    aria-valuemin={0}
                    aria-valuemax={100}
                >
                    <span style={{ width: `${paidPercent}%` }} />
                </div>
                {order.balanceKobo > 0 ? (
                    <p className={styles.balance}>
                        Still to pay <strong>{formatNaira(order.balanceKobo)}</strong>
                    </p>
                ) : (
                    <p className={styles.balance} data-paid>
                        Fully paid
                    </p>
                )}

                {order.payments.length > 0 && (
                    <ul className={styles.list} aria-label="Payments">
                        {order.payments.map((payment) => {
                            const Icon = METHOD_ICONS[payment.method];
                            const busy = confirm.isPending || remove.isPending;
                            return (
                                <li
                                    key={payment.id}
                                    className={styles.row}
                                    data-status={payment.status}
                                >
                                    <span className={styles.methodIcon} aria-hidden>
                                        <Icon size={18} />
                                    </span>
                                    <div className={styles.rowText}>
                                        <p className={styles.rowTop}>
                                            <span>{PAYMENT_METHOD_LABELS[payment.method]}</span>
                                            <span className={styles.amount}>
                                                {formatNaira(payment.amountKobo)}
                                            </span>
                                        </p>
                                        <p className={styles.muted}>
                                            {payment.status === "PENDING"
                                                ? "Waiting for the money"
                                                : payment.status === "VOIDED"
                                                  ? "Removed"
                                                  : formatDateTime(
                                                        payment.confirmedAt ?? payment.createdAt,
                                                    )}
                                            {payment.note && `. ${payment.note}`}
                                        </p>
                                        {payment.status !== "VOIDED" && (
                                            <div className={styles.rowActions}>
                                                {payment.status === "PENDING" && (
                                                    <Button
                                                        size="sm"
                                                        onClick={() => confirm.mutate(ref(payment))}
                                                        disabled={busy}
                                                    >
                                                        Money received
                                                    </Button>
                                                )}
                                                <button
                                                    type="button"
                                                    className={styles.remove}
                                                    onClick={() => handleRemove(payment)}
                                                    disabled={busy}
                                                >
                                                    Remove
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                )}

                {isRecording ? (
                    <PaymentForm
                        order={order}
                        leftKobo={leftKobo}
                        onDone={() => setIsRecording(false)}
                    />
                ) : (
                    canRecord && (
                        <Button
                            variant="secondary"
                            icon={Plus}
                            fullWidth
                            onClick={() => setIsRecording(true)}
                        >
                            Record payment
                        </Button>
                    )
                )}
                {order.status === "CANCELLED" && order.paidKobo > 0 && (
                    <p className={styles.muted}>
                        {formatNaira(order.paidKobo)} was paid on this cancelled order. Refund the
                        customer if the money is not kept.
                    </p>
                )}
            </div>
        </section>
    );
}
