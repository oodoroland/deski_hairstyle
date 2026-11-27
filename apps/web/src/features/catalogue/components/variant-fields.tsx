"use client";

import { TextField } from "@/components/ui/text-field";
import type { VariantFormValues } from "../catalogue-schemas";
import type { FormErrors } from "../form-errors";
import { OptionsEditor } from "./options-editor";
import styles from "./catalogue.module.css";

type VariantFieldsProps = {
    values: VariantFormValues;
    onChange: (values: VariantFormValues) => void;
    errors: FormErrors;
};

export const EMPTY_VARIANT: VariantFormValues = { price: "", oldPrice: "", sku: "", options: [] };

/** Price, old price, SKU and options: shared by "new product" and "add/edit variant". */
export function VariantFields({ values, onChange, errors }: VariantFieldsProps) {
    return (
        <div className={styles.stack}>
            <div className={styles.grid}>
                <TextField
                    label="Price (₦)"
                    value={values.price}
                    onChange={(event) => onChange({ ...values, price: event.target.value })}
                    inputMode="decimal"
                    placeholder="25000"
                    error={errors.price}
                    required
                />
                <TextField
                    label="Old price (₦, optional)"
                    value={values.oldPrice}
                    onChange={(event) => onChange({ ...values, oldPrice: event.target.value })}
                    inputMode="decimal"
                    hint="Shown crossed out in the shop. Must be higher than the price."
                    error={errors.oldPrice}
                />
                <TextField
                    label="SKU (optional)"
                    value={values.sku}
                    onChange={(event) => onChange({ ...values, sku: event.target.value })}
                    maxLength={64}
                    hint="Leave blank to generate one, e.g. BS-0042."
                    error={errors.sku}
                />
            </div>
            <OptionsEditor
                options={values.options}
                onChange={(options) => onChange({ ...values, options })}
                error={errors.options}
            />
        </div>
    );
}
