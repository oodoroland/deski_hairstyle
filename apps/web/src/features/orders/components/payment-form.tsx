"use client";

import { useState, type FormEvent } from "react";
import { Check } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { ApiError, errorMessage } from "@/lib/api-error";
import { formatNaira, koboToInput, parseNairaToKobo } from "@/lib/money";
import { useRecordPayment } from "../order-queries";
import type { Order } from "../order-schemas";
import { PAYMENT_METHODS, PAYMENT_METHOD_LABELS, type PaymentMethod } from "../payment-schemas";
import { ChoiceChips } from "./choice-chips";
import styles from "./payments.module.css";

type PaymentFormProps = {
    order: Order;
    /** What can still be recorded: the balance less transfers waiting to be confirmed. */
    leftKobo: number;
    onDone: () => void;
};

/**
 * Record money for an order. The amount starts at what is left to pay, so a
 * full payment is one tap; walk-in customers usually pay cash, others transfer.
 */
export function PaymentForm({ order, leftKobo, onDone }: PaymentFormProps) {
    const record = useRecordPayment();
    const [method, setMethod] = useState<PaymentMethod>(
        order.source === "WALK_IN" ? "CASH" : "BANK_TRANSFER",
    );
    const [amount, setAmount] = useState(koboToInput(leftKobo));
    const [note, setNote] = useState("");
    const [amountError, setAmountError] = useState<string>();

    const serverFields = record.error instanceof ApiError ? record.error.fields : {};

    function handleSubmit(event: FormEvent) {
        event.preventDefault();
        const amountKobo = parseNairaToKobo(amount);
        if (!amountKobo) return setAmountError("Enter the amount, e.g. 25,000.");
        if (amountKobo > leftKobo) {
            return setAmountError(`At most ${formatNaira(leftKobo)} is left to pay.`);
        }
        record.mutate(
            { orderId: order.id, payment: { method, amountKobo, note: note.trim() } },
            { onSuccess: onDone },
        );
    }

    return (
        <form className={styles.form} onSubmit={handleSubmit} noValidate>
            <p className={styles.formTitle}>Record a payment</p>
            {record.error && !serverFields.amountKobo && (
                <Alert>{errorMessage(record.error)}</Alert>
            )}
            <div>
                <p className={styles.label}>How did they pay?</p>
                <ChoiceChips
                    name="payment-method"
                    label="How did they pay?"
                    options={PAYMENT_METHODS}
                    labels={PAYMENT_METHOD_LABELS}
                    value={method}
                    onChange={setMethod}
                    className={styles.methods}
                />
            </div>
            <TextField
                label="Amount (₦)"
                inputMode="decimal"
                value={amount}
                onChange={(event) => {
                    setAmount(event.target.value);
                    setAmountError(undefined);
                }}
                error={amountError ?? serverFields.amountKobo}
                hint={`${formatNaira(leftKobo)} left to pay`}
                autoFocus
            />
            <TextField
                label="Note (optional)"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                maxLength={200}
                placeholder={method === "BANK_TRANSFER" ? "e.g. GTBank, ref 0042" : "e.g. Deposit"}
            />
            {method === "BANK_TRANSFER" && (
                <p className={styles.muted}>
                    A transfer waits until you confirm the money is in the account.
                </p>
            )}
            <div className={styles.formActions}>
                <Button variant="secondary" onClick={onDone} disabled={record.isPending}>
                    Cancel
                </Button>
                <Button type="submit" icon={Check} isLoading={record.isPending}>
                    Save payment
                </Button>
            </div>
        </form>
    );
}
