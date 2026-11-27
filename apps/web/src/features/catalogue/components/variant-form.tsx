"use client";

import { useState, type FormEvent } from "react";
import { Save, X } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { koboToInput } from "@/lib/money";
import { addVariant, updateVariant } from "../catalogue-api";
import {
    toVariantPayload,
    variantFormSchema,
    type Variant,
    type VariantFormValues,
} from "../catalogue-schemas";
import { apiErrors, zodErrors, type FormErrors } from "../form-errors";
import { EMPTY_VARIANT, VariantFields } from "./variant-fields";
import styles from "./catalogue.module.css";

type VariantFormProps = {
    productId: string;
    /** Absent when adding a new variant. */
    variant?: Variant;
    onSaved: () => void;
    onCancel: () => void;
};

function initialValues(variant?: Variant): VariantFormValues {
    if (!variant) return EMPTY_VARIANT;
    return {
        price: koboToInput(variant.priceKobo),
        oldPrice:
            variant.compareAtPriceKobo === null ? "" : koboToInput(variant.compareAtPriceKobo),
        sku: variant.sku,
        options: variant.options,
    };
}

export function VariantForm({ productId, variant, onSaved, onCancel }: VariantFormProps) {
    const [values, setValues] = useState(() => initialValues(variant));
    const [errors, setErrors] = useState<FormErrors>({});
    const [isSaving, setIsSaving] = useState(false);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (isSaving) return;
        const parsed = variantFormSchema.safeParse(values);
        if (!parsed.success) return setErrors(zodErrors(parsed.error));

        setErrors({});
        setIsSaving(true);
        try {
            const payload = toVariantPayload(parsed.data);
            if (variant) await updateVariant(productId, variant.id, payload);
            else await addVariant(productId, payload);
            onSaved();
        } catch (caught) {
            setErrors(apiErrors(caught));
            setIsSaving(false);
        }
    }

    return (
        <form className={`${styles.card} ${styles.stack}`} onSubmit={handleSubmit} noValidate>
            <h3 className={styles.sectionTitle}>{variant ? "Edit variant" : "New variant"}</h3>
            {errors.form && <Alert>{errors.form}</Alert>}
            <VariantFields values={values} onChange={setValues} errors={errors} />
            <div className={styles.row}>
                <Button type="submit" icon={Save} isLoading={isSaving}>
                    {variant ? "Save variant" : "Add variant"}
                </Button>
                <Button variant="secondary" icon={X} onClick={onCancel}>
                    Cancel
                </Button>
            </div>
        </form>
    );
}
