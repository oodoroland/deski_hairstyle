"use client";

import { Minus, Plus, X } from "lucide-react";
import { formatNaira } from "@/lib/money";
import { MAX_ITEM_QUANTITY } from "../order-schemas";
import type { OrderLine } from "../use-order-form";
import styles from "./orders.module.css";

type OrderLinesProps = {
    lines: OrderLine[];
    onQuantity: (variantId: string, quantity: number) => void;
    onRemove: (variantId: string) => void;
};

/** The items in the order: quantity with − and + (never above what is available), line total. */
export function OrderLines({ lines, onQuantity, onRemove }: OrderLinesProps) {
    if (lines.length === 0) {
        return <p className={styles.empty}>No items yet. Search above to add one.</p>;
    }
    return (
        <ul className={styles.lines} aria-label="Items in this order">
            {lines.map((line) => {
                const name = `${line.productName} (${line.variantLabel})`;
                const max = Math.min(line.available, MAX_ITEM_QUANTITY);
                return (
                    <li key={line.variantId} className={styles.line}>
                        <div className={styles.lineName}>
                            <span className={styles.strong}>{line.productName}</span>
                            <span className={styles.muted}>
                                {line.variantLabel} · {formatNaira(line.priceKobo)} each
                            </span>
                        </div>
                        <div
                            className={styles.stepper}
                            role="group"
                            aria-label={`Quantity of ${name}`}
                        >
                            <button
                                type="button"
                                className={styles.stepButton}
                                onClick={() => onQuantity(line.variantId, line.quantity - 1)}
                                disabled={line.quantity <= 1}
                                aria-label="One less"
                            >
                                <Minus size={16} aria-hidden />
                            </button>
                            <input
                                className={styles.stepInput}
                                inputMode="numeric"
                                value={line.quantity}
                                onChange={(event) => {
                                    const next = Number(event.target.value.replace(/\D/g, ""));
                                    onQuantity(line.variantId, Math.min(Math.max(next, 1), max));
                                }}
                                aria-label={`Quantity of ${name}`}
                            />
                            <button
                                type="button"
                                className={styles.stepButton}
                                onClick={() => onQuantity(line.variantId, line.quantity + 1)}
                                disabled={line.quantity >= max}
                                aria-label="One more"
                            >
                                <Plus size={16} aria-hidden />
                            </button>
                        </div>
                        <span className={styles.lineTotal}>
                            {formatNaira(line.priceKobo * line.quantity)}
                        </span>
                        <button
                            type="button"
                            className={styles.removeLine}
                            onClick={() => onRemove(line.variantId)}
                            aria-label={`Remove ${name}`}
                        >
                            <X size={18} aria-hidden />
                        </button>
                    </li>
                );
            })}
        </ul>
    );
}
