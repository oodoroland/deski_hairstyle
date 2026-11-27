"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { TextAreaField } from "@/components/ui/textarea-field";
import { TextField } from "@/components/ui/text-field";
import { createProduct } from "../catalogue-api";
import { toVariantPayload, variantFormSchema, type VariantFormValues } from "../catalogue-schemas";
import { apiErrors, zodErrors, type FormErrors } from "../form-errors";
import { CategorySelect } from "./category-select";
import { EMPTY_VARIANT, VariantFields } from "./variant-fields";
import styles from "./catalogue.module.css";

export function ProductCreateForm() {
    const router = useRouter();
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [categoryId, setCategoryId] = useState("");
    const [variant, setVariant] = useState<VariantFormValues>(EMPTY_VARIANT);
    const [errors, setErrors] = useState<FormErrors>({});
    const [isSaving, setIsSaving] = useState(false);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (isSaving) return;

        const parsed = variantFormSchema.safeParse(variant);
        const nextErrors: FormErrors = parsed.success ? {} : zodErrors(parsed.error);
        if (!name.trim()) nextErrors.name = "Name is required.";
        setErrors(nextErrors);
        if (!parsed.success || Object.keys(nextErrors).length > 0) return;

        setIsSaving(true);
        try {
            const { product } = await createProduct({
                name: name.trim(),
                description: description.trim(),
                categoryId: categoryId || null,
                variant: toVariantPayload(parsed.data),
            });
            router.push(`/dashboard/products/${product.id}`);
        } catch (caught) {
            setErrors(apiErrors(caught));
            setIsSaving(false);
        }
    }

    return (
        <form className={styles.stack} onSubmit={handleSubmit} noValidate>
            {errors.form && <Alert>{errors.form}</Alert>}
            <section className={`${styles.card} ${styles.stack}`}>
                <h2 className={styles.sectionTitle}>Details</h2>
                <TextField
                    label="Name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    maxLength={120}
                    error={errors.name}
                    required
                />
                <CategorySelect
                    value={categoryId}
                    onChange={setCategoryId}
                    error={errors.categoryId}
                />
                <TextAreaField
                    label="Description"
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    maxLength={5000}
                    error={errors.description}
                />
            </section>
            <section className={`${styles.card} ${styles.stack}`}>
                <h2 className={styles.sectionTitle}>Price and options</h2>
                <p className={styles.muted}>
                    This becomes the default version. You can add more lengths or colours after
                    saving.
                </p>
                <VariantFields values={variant} onChange={setVariant} errors={errors} />
            </section>
            <div>
                <Button type="submit" icon={Save} isLoading={isSaving}>
                    Save product
                </Button>
            </div>
        </form>
    );
}
