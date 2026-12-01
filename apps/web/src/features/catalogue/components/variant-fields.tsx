"use client";

import { TextField } from "@/components/ui/text-field";
import type { OptionDefinition, VariantFormValues } from "../catalogue-schemas";
import type { FormErrors } from "../form-errors";
import { OptionValueFields } from "./option-value-fields";
import { PriceFields } from "./price-fields";
import styles from "./catalogue.module.css";

type VariantFieldsProps = {
    values: VariantFormValues;
    /** The product's options; [] for a single-version product (no option fields). */
    definitions: OptionDefinition[];
    /** Opening stock is asked only when creating; later changes go through Stock. */
    isNew: boolean;
    onChange: (values: VariantFormValues) => void;
    errors: FormErrors;
};

export const EMPTY_VARIANT: VariantFormValues = {
    price: "",
    compareAtPrice: "",
    costPrice: "",
    sku: "",
    openingStock: "",
    options: [],
};

/** Options first (which version this is), then prices, SKU and opening stock. */
export function VariantFields({
    values,
    definitions,
    isNew,
    onChange,
    errors,
}: VariantFieldsProps) {
    return (
        <div className={styles.stack}>
            {definitions.length > 0 && (
                <OptionValueFields
                    definitions={definitions}
                    options={values.options}
                    onChange={(options) => onChange({ ...values, options })}
                    error={errors.options}
                />
            )}
            <PriceFields
                values={values}
                onChange={(patch) => onChange({ ...values, ...patch })}
                errors={errors}
            />
            <div className={styles.grid}>
                <TextField
                    label="SKU"
                    value={values.sku}
                    onChange={(event) => onChange({ ...values, sku: event.target.value })}
                    maxLength={64}
                    hint={isNew ? "Leave blank to generate one, e.g. BS-0042." : undefined}
                    error={errors.sku}
                />
                {isNew && (
                    <TextField
                        label="Opening stock"
                        value={values.openingStock}
                        onChange={(event) =>
                            onChange({ ...values, openingStock: event.target.value })
                        }
                        inputMode="numeric"
                        placeholder="0"
                        hint="Units on the shelf now."
                        error={errors.openingStock}
                    />
                )}
            </div>
        </div>
    );
}
