"use client";

import { useState, type FormEvent } from "react";
import { Save, X } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { SelectField } from "@/components/ui/select-field";
import { TextField } from "@/components/ui/text-field";
import { errorMessage } from "@/lib/api-error";
import { useFieldErrors } from "@/lib/use-field-errors";
import { useAdjust, useRestock } from "../inventory-queries";
import { QUANTITY_MESSAGE, parseQuantity } from "../inventory-schemas";
import styles from "./inventory.module.css";

type StockChangeFormProps = {
    variantId: string;
    mode: "restock" | "adjust";
    onDone: () => void;
    onCancel: () => void;
};

/**
 * Restock: stock arrived. Adjust: a correction in either direction, which
 * must say why, because the history is the record of what happened.
 */
export function StockChangeForm({ variantId, mode, onDone, onCancel }: StockChangeFormProps) {
    const [direction, setDirection] = useState<"remove" | "add">("remove");
    const [quantity, setQuantity] = useState("");
    const [note, setNote] = useState("");
    const restock = useRestock();
    const adjust = useAdjust();
    const { errors, setErrors, clear } = useFieldErrors();
    const isSaving = restock.isPending || adjust.isPending;

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (isSaving) return;
        const amount = parseQuantity(quantity);
        const nextErrors = {
            ...(amount === null ? { quantity: QUANTITY_MESSAGE } : {}),
            ...(mode === "adjust" && !note.trim() ? { note: "Say why the stock changed." } : {}),
        };
        setErrors(nextErrors);
        if (amount === null || Object.keys(nextErrors).length > 0) return;

        try {
            if (mode === "restock") {
                await restock.mutateAsync({ variantId, quantity: amount, note: note.trim() });
            } else {
                const quantity = direction === "remove" ? -amount : amount;
                await adjust.mutateAsync({ variantId, quantity, note: note.trim() });
            }
            onDone();
        } catch (caught) {
            setErrors({ form: errorMessage(caught) });
        }
    }

    return (
        <form className={styles.panel} onSubmit={handleSubmit} noValidate>
            {errors.form && <Alert>{errors.form}</Alert>}
            <div className={styles.fields}>
                {mode === "adjust" && (
                    <SelectField
                        label="Change"
                        value={direction}
                        onChange={(event) => {
                            setDirection(event.target.value as "remove" | "add");
                            clear();
                        }}
                    >
                        <option value="remove">Remove</option>
                        <option value="add">Add</option>
                    </SelectField>
                )}
                <TextField
                    label={mode === "restock" ? "Quantity received" : "Quantity"}
                    value={quantity}
                    onChange={(event) => {
                        setQuantity(event.target.value);
                        clear("quantity");
                    }}
                    inputMode="numeric"
                    error={errors.quantity}
                    autoFocus
                />
                <TextField
                    label={mode === "restock" ? "Note (optional)" : "Reason"}
                    value={note}
                    onChange={(event) => {
                        setNote(event.target.value);
                        clear("note");
                    }}
                    maxLength={200}
                    placeholder={
                        mode === "restock" ? "e.g. Delivery from supplier" : "e.g. Damaged, recount"
                    }
                    error={errors.note}
                />
            </div>
            <div className={styles.buttons}>
                <Button type="submit" icon={Save} isLoading={isSaving}>
                    {mode === "restock" ? "Add stock" : "Save adjustment"}
                </Button>
                <Button variant="secondary" icon={X} onClick={onCancel}>
                    Cancel
                </Button>
            </div>
        </form>
    );
}
