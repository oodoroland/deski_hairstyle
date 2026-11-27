"use client";

import { useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { errorMessage } from "@/lib/api-error";
import { useApiResource } from "@/lib/use-api-resource";
import { createCategory, listCategories } from "../catalogue-api";
import { CategoryRow } from "./category-row";
import styles from "./catalogue.module.css";

export function CategoryManager() {
    const { state, reload } = useApiResource("categories", listCategories);
    const [name, setName] = useState("");
    const [error, setError] = useState("");
    const [isSaving, setIsSaving] = useState(false);

    async function handleAdd(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!name.trim() || isSaving) return;
        setIsSaving(true);
        setError("");
        try {
            await createCategory(name.trim());
            setName("");
            reload();
        } catch (caught) {
            setError(errorMessage(caught));
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <div className={styles.stack}>
            <form className={`${styles.card} ${styles.row}`} onSubmit={handleAdd}>
                <div className={styles.grow}>
                    <TextField
                        label="New category"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        maxLength={120}
                        placeholder="e.g. Lace wigs"
                    />
                </div>
                <Button type="submit" icon={Plus} isLoading={isSaving} disabled={!name.trim()}>
                    Add category
                </Button>
            </form>

            {error && <Alert>{error}</Alert>}

            {state.status === "loading" && <p aria-busy="true">Loading categories…</p>}
            {state.status === "error" && (
                <Alert
                    action={
                        <Button variant="secondary" onClick={reload}>
                            Retry
                        </Button>
                    }
                >
                    {state.message}
                </Alert>
            )}
            {state.status === "ready" && (
                <div className={styles.tableWrap}>
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th scope="col">Name</th>
                                <th scope="col">Products</th>
                                <th scope="col">
                                    <span className="visually-hidden">Actions</span>
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {state.data.items.length === 0 ? (
                                <tr>
                                    <td colSpan={3} className={styles.empty}>
                                        No categories yet.
                                    </td>
                                </tr>
                            ) : (
                                state.data.items.map((category) => (
                                    <CategoryRow
                                        key={category.id}
                                        category={category}
                                        onChanged={reload}
                                    />
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
