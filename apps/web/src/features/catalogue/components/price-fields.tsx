"use client";

import { TextField } from "@/components/ui/text-field";
import type { VariantFormValues } from "../catalogue-schemas";
import type { FormErrors } from "../form-errors";
import styles from "./catalogue.module.css";

type PriceValues = Pick<VariantFormValues, "price" | "compareAtPrice" | "costPrice">;

type PriceFieldsProps = {
    values: PriceValues;
    onChange: (patch: Partial<PriceValues>) => void;
    errors: FormErrors;
};

/** Price, compare-at price (shown crossed out) and cost price (admin only), in naira as typed. */
export function PriceFields({ values, onChange, errors }: PriceFieldsProps) {
    return (
        <div className={styles.priceGrid}>
            <TextField
                label="Price (₦)"
                value={values.price}
                onChange={(event) => onChange({ price: event.target.value })}
                inputMode="decimal"
                placeholder="25000"
                error={errors.price}
                required
            />
            <TextField
                label="Compare at Price (₦)"
                value={values.compareAtPrice}
                onChange={(event) => onChange({ compareAtPrice: event.target.value })}
                inputMode="decimal"
                title="Shown crossed out in the shop"
                error={errors.compareAtPrice}
            />
            <TextField
                label="Cost Price (₦)"
                value={values.costPrice}
                onChange={(event) => onChange({ costPrice: event.target.value })}
                inputMode="decimal"
                title="What you paid. Only you see this."
                error={errors.costPrice}
            />
        </div>
    );
}
