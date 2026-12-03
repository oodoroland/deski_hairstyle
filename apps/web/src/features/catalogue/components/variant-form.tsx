"use client";

import { useState, type FormEvent } from "react";
import { Save, X } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { koboToInput } from "@/lib/money";
import { useScrollIntoView } from "@/lib/use-scroll-into-view";
import { useAddVariant, useUpdateVariant } from "../catalogue-queries";
import {
    toVariantPayload,
    variantFormSchema,
    type OptionDefinition,
    type Variant,
    type VariantFormValues,
} from "../catalogue-schemas";
import { changedKeys, useFieldErrors } from "@/lib/use-field-errors";
import { apiErrors, zodErrors, type FormErrors } from "../form-errors";
import { EMPTY_VARIANT, VariantFields } from "./variant-fields";
import styles from "./catalogue.module.css";

type VariantFormProps = {
    productId: string;
    /** The product's options; a new variant needs a value for each. */
    definitions: OptionDefinition[];
    /** Absent when adding a new variant. */
    variant?: Variant;
    onSaved: () => void;
    onCancel: () => void;
};

function initialValues(definitions: OptionDefinition[], variant?: Variant): VariantFormValues {
    if (!variant) {
        return { ...EMPTY_VARIANT, options: definitions.map((d) => ({ name: d.name, value: "" })) };
    }
    return {
        price: koboToInput(variant.priceKobo),
        compareAtPrice:
            variant.compareAtPriceKobo === null ? "" : koboToInput(variant.compareAtPriceKobo),
        costPrice: variant.costPriceKobo === null ? "" : koboToInput(variant.costPriceKobo),
        sku: variant.sku,
        openingStock: "",
        // One entry per product option, so an older variant missing one asks for it.
        options: definitions.length
            ? definitions.map((d) => ({
                  name: d.name,
                  value: variant.options.find((o) => o.name === d.name)?.value ?? "",
              }))
            : variant.options,
    };
}

/** Add or edit one variant. Editing also holds "default" and "on sale", which change less often. */
export function VariantForm(props: VariantFormProps) {
    const { productId, definitions, variant, onSaved, onCancel } = props;
    const addVariant = useAddVariant();
    const updateVariant = useUpdateVariant();
    const [values, setValues] = useState(() => initialValues(definitions, variant));
    const [isDefault, setIsDefault] = useState(variant?.isDefault ?? false);
    const [isActive, setIsActive] = useState(variant?.isActive ?? true);
    const { errors, setErrors, clear } = useFieldErrors<FormErrors>();

    /** VariantFields sends the whole object; clear errors of the fields that changed. */
    function handleChange(next: VariantFormValues) {
        clear(...changedKeys(values, next));
        setValues(next);
    }
    const isSaving = addVariant.isPending || updateVariant.isPending;

    const formRef = useScrollIntoView<HTMLFormElement>();

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (isSaving) return;
        if (values.options.some((option) => !option.value.trim())) {
            return setErrors({ options: "Choose a value for every option." });
        }
        const parsed = variantFormSchema.safeParse(values);
        if (!parsed.success) return setErrors(zodErrors(parsed.error));

        setErrors({});
        try {
            const payload = toVariantPayload(parsed.data);
            if (variant) {
                await updateVariant.mutateAsync([
                    productId,
                    variant.id,
                    {
                        ...payload,
                        ...(isDefault && !variant.isDefault ? { isDefault: true as const } : {}),
                        ...(isActive !== variant.isActive ? { isActive } : {}),
                    },
                ]);
            } else {
                const openingStock = parsed.data.openingStock;
                await addVariant.mutateAsync([productId, { ...payload, openingStock }]);
            }
            onSaved();
        } catch (caught) {
            setErrors(apiErrors(caught));
        }
    }

    return (
        <form
            ref={formRef}
            className={`${styles.card} ${styles.stack}`}
            onSubmit={handleSubmit}
            noValidate
        >
            <h3 className={styles.sectionTitle}>{variant ? "Edit variant" : "New variant"}</h3>
            {errors.form && <Alert>{errors.form}</Alert>}
            <VariantFields
                values={values}
                definitions={definitions}
                isNew={!variant}
                onChange={handleChange}
                errors={errors}
            />
            {variant && (
                <div className={styles.stack}>
                    <Checkbox
                        label="Default: shown first in the shop"
                        checked={isDefault}
                        onChange={(event) => {
                            setIsDefault(event.target.checked);
                            if (event.target.checked) setIsActive(true);
                        }}
                        // Choose another variant as the default to change this one.
                        disabled={variant.isDefault}
                    />
                    <Checkbox
                        label="On sale: customers can buy it"
                        checked={isActive}
                        onChange={(event) => setIsActive(event.target.checked)}
                        disabled={isDefault}
                    />
                    {(variant.isDefault || isDefault) && (
                        <p className={styles.muted}>
                            The default is always on sale. To change it, make another variant the
                            default.
                        </p>
                    )}
                </div>
            )}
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
