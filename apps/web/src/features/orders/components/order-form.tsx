"use client";

import type { KeyboardEvent } from "react";
import { ClipboardCheck } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { TextAreaField } from "@/components/ui/textarea-field";
import { TextField } from "@/components/ui/text-field";
import { formatNaira } from "@/lib/money";
import { useUnsavedChangesWarning } from "@/lib/use-unsaved-changes-warning";
import { useOrderForm } from "../use-order-form";
import { CustomerFields } from "./customer-fields";
import { ItemPicker } from "./item-picker";
import { OrderLines } from "./order-lines";
import { ORDER_SOURCES, SOURCE_LABELS } from "../order-schemas";
import { ChoiceChips } from "./choice-chips";
import styles from "./orders.module.css";

/** Enter in a text box must not record the order; only the button does. */
function preventEnterSubmit(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key === "Enter" && event.target instanceof HTMLInputElement) event.preventDefault();
}

/**
 * Record an order taken outside the shop's website: who, what, where it came
 * from, and the money. Saving holds the stock until the order is completed or
 * cancelled.
 */
export function OrderForm() {
    const form = useOrderForm();
    const { fields, set, errors, totals } = form;
    useUnsavedChangesWarning(form.isDirty);
    const itemCount = fields.lines.reduce((sum, line) => sum + line.quantity, 0);

    const submitButton = (
        <Button type="submit" icon={ClipboardCheck} isLoading={form.isSaving} fullWidth>
            Record order
        </Button>
    );

    return (
        <form onSubmit={form.handleSubmit} onKeyDown={preventEnterSubmit} noValidate>
            <div className={styles.layout}>
                <div className={styles.main}>
                    <section className={styles.card} aria-labelledby="order-customer">
                        <h2 id="order-customer" className={styles.cardHeader}>
                            Customer
                        </h2>
                        <CustomerFields fields={fields} set={set} errors={errors} />
                    </section>

                    <section className={styles.card} aria-labelledby="order-items">
                        <h2 id="order-items" className={styles.cardHeader}>
                            Items
                        </h2>
                        <div className={styles.cardBody}>
                            <ItemPicker
                                added={fields.lines.map((line) => line.variantId)}
                                onAdd={set.addLine}
                            />
                            <OrderLines
                                lines={fields.lines}
                                onQuantity={set.setQuantity}
                                onRemove={set.removeLine}
                            />
                            {errors.items && <p className={styles.error}>{errors.items}</p>}
                        </div>
                    </section>

                    <section className={styles.card} aria-labelledby="order-details">
                        <h2 id="order-details" className={styles.cardHeader}>
                            Order details
                        </h2>
                        <div className={styles.cardBody}>
                            <div>
                                <p className={styles.label}>Where did the order come from?</p>
                                <ChoiceChips
                                    name="order-source"
                                    label="Where did the order come from?"
                                    options={ORDER_SOURCES}
                                    labels={SOURCE_LABELS}
                                    // icons={SOURCE_ICONS}
                                    value={fields.source}
                                    onChange={set.source}
                                />
                            </div>
                            <TextAreaField
                                label="Note (optional)"
                                value={fields.note}
                                onChange={(event) => set.note(event.target.value)}
                                maxLength={500}
                                showCount
                                placeholder="e.g. Deliver after 4pm to Lekki Phase 1"
                            />
                        </div>
                    </section>
                </div>

                <aside className={styles.aside}>
                    <section className={styles.card} aria-labelledby="order-summary">
                        <h2 id="order-summary" className={styles.cardHeader}>
                            Summary
                        </h2>
                        <div className={styles.cardBody}>
                            {errors.form && <Alert>{errors.form}</Alert>}
                            <dl className={styles.totals}>
                                <div>
                                    <dt>Items ({itemCount})</dt>
                                    <dd>{formatNaira(totals.subtotalKobo)}</dd>
                                </div>
                            </dl>
                            <TextField
                                label="Discount (₦)"
                                inputMode="decimal"
                                value={fields.discount}
                                onChange={(event) => set.discount(event.target.value)}
                                placeholder="0"
                                error={errors.discount}
                            />
                            {fields.deliveryMethod === "DELIVERY" && (
                                <TextField
                                    label="Delivery fee (₦)"
                                    inputMode="decimal"
                                    value={fields.deliveryFee}
                                    onChange={(event) => set.deliveryFee(event.target.value)}
                                    placeholder="0"
                                    error={errors.deliveryFee}
                                />
                            )}
                            <dl className={styles.totals}>
                                <div className={styles.grandTotal}>
                                    <dt>Total</dt>
                                    <dd>{formatNaira(Math.max(totals.totalKobo, 0))}</dd>
                                </div>
                            </dl>
                            <div className={styles.desktopSubmit}>{submitButton}</div>
                            <p className={styles.muted}>
                                The items are held for this order until you complete or cancel it.
                            </p>
                        </div>
                    </section>
                </aside>

                <div className={styles.mobileBar}>
                    <p className={styles.barTotal}>
                        Total <strong>{formatNaira(Math.max(totals.totalKobo, 0))}</strong>
                    </p>
                    {submitButton}
                </div>
            </div>
        </form>
    );
}
