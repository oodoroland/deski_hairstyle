"use client";

import { UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TextAreaField } from "@/components/ui/textarea-field";
import { TextField } from "@/components/ui/text-field";
import { DELIVERY_LABELS, DELIVERY_METHODS } from "../order-schemas";
import { useCustomerByPhone } from "../order-queries";
import { ChoiceChips } from "./choice-chips";
import type { useOrderForm } from "../use-order-form";
import styles from "./orders.module.css";

type Form = ReturnType<typeof useOrderForm>;
type CustomerFieldsProps = Pick<Form, "fields" | "set" | "errors">;

/**
 * Phone first: it is how a returning customer is recognised. When the number
 * is known, one tap fills in the saved name, email and delivery address.
 * Pickup or delivery sits here too, so the address is asked for with the person.
 */
export function CustomerFields({ fields, set, errors }: CustomerFieldsProps) {
    const saved = useCustomerByPhone(fields.phone).data ?? null;
    const isFilled = saved && fields.name.trim() === saved.name;

    return (
        <div className={styles.cardBody}>
            <TextField
                label="Phone number"
                type="tel"
                inputMode="tel"
                autoComplete="off"
                value={fields.phone}
                onChange={(event) => set.phone(event.target.value)}
                placeholder="0803 123 4567"
                error={errors.phone}
                required
            />
            {saved && !isFilled && (
                <div className={styles.returning} role="status">
                    <UserCheck size={20} aria-hidden className={styles.returningIcon} />
                    <p>
                        <strong>{saved.name}</strong> has ordered before ({saved.orderCount}{" "}
                        {saved.orderCount === 1 ? "order" : "orders"}).
                    </p>
                    <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                            set.name(saved.name);
                            if (saved.email) set.email(saved.email);
                            if (saved.address) {
                                set.deliveryMethod("DELIVERY");
                                set.deliveryAddress(saved.address);
                            }
                        }}
                    >
                        Use saved details
                    </Button>
                </div>
            )}
            <div className={styles.pair}>
                <TextField
                    label="Customer name"
                    value={fields.name}
                    onChange={(event) => set.name(event.target.value)}
                    maxLength={120}
                    error={errors.name}
                    required
                />
                <TextField
                    label="Email (optional)"
                    type="email"
                    value={fields.email}
                    onChange={(event) => set.email(event.target.value)}
                    error={errors.email}
                />
            </div>
            <div>
                <p className={styles.label}>How will they get it?</p>
                <ChoiceChips
                    name="delivery-method"
                    label="How will they get it?"
                    options={DELIVERY_METHODS}
                    labels={DELIVERY_LABELS}
                    value={fields.deliveryMethod}
                    onChange={set.deliveryMethod}
                />
            </div>
            {fields.deliveryMethod === "DELIVERY" && (
                <TextAreaField
                    label="Delivery address"
                    value={fields.deliveryAddress}
                    onChange={(event) => set.deliveryAddress(event.target.value)}
                    maxLength={300}
                    rows={2}
                    placeholder="e.g. 12 Admiralty Way, Lekki Phase 1, Lagos"
                    hint="Saved for this customer's next order."
                    error={errors.deliveryAddress}
                    required
                />
            )}
        </div>
    );
}
