"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Save, Trash2 } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { TextAreaField } from "@/components/ui/textarea-field";
import { TextField } from "@/components/ui/text-field";
import { deleteProduct, updateProduct } from "../catalogue-api";
import type { Product } from "../catalogue-schemas";
import { apiErrors, type FormErrors } from "../form-errors";
import { CategorySelect } from "./category-select";
import styles from "./catalogue.module.css";

type ProductDetailsFormProps = { product: Product; onSaved: () => void };

export function ProductDetailsForm({ product, onSaved }: ProductDetailsFormProps) {
    const router = useRouter();
    const [name, setName] = useState(product.name);
    const [description, setDescription] = useState(product.description);
    const [categoryId, setCategoryId] = useState(product.category?.id ?? "");
    const [errors, setErrors] = useState<FormErrors>({});
    const [status, setStatus] = useState<"idle" | "saving" | "saved" | "deleting">("idle");

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!name.trim()) return setErrors({ name: "Name is required." });
        setErrors({});
        setStatus("saving");
        try {
            await updateProduct(product.id, {
                name: name.trim(),
                description: description.trim(),
                categoryId: categoryId || null,
            });
            setStatus("saved");
            onSaved();
        } catch (caught) {
            setErrors(apiErrors(caught));
            setStatus("idle");
        }
    }

    async function handleDelete() {
        if (!window.confirm(`Delete "${product.name}" and all its variants?`)) return;
        setStatus("deleting");
        try {
            await deleteProduct(product.id);
            router.push("/dashboard/products");
        } catch (caught) {
            setErrors(apiErrors(caught));
            setStatus("idle");
        }
    }

    return (
        <form className={`${styles.card} ${styles.stack}`} onSubmit={handleSubmit} noValidate>
            <h2 className={styles.sectionTitle}>Details</h2>
            {errors.form && <Alert>{errors.form}</Alert>}
            <TextField
                label="Name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={120}
                error={errors.name}
                required
            />
            <CategorySelect value={categoryId} onChange={setCategoryId} error={errors.categoryId} />
            <TextAreaField
                label="Description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                maxLength={5000}
                error={errors.description}
            />
            <div className={styles.row}>
                <Button type="submit" icon={Save} isLoading={status === "saving"}>
                    Save details
                </Button>
                {status === "saved" && (
                    <span role="status" className={styles.muted}>
                        Saved.
                    </span>
                )}
                <Button
                    variant="danger"
                    icon={Trash2}
                    onClick={handleDelete}
                    isLoading={status === "deleting"}
                    className={styles.pushRight}
                >
                    Delete product
                </Button>
            </div>
        </form>
    );
}
