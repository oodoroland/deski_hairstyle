"use client";

import { useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { SkeletonRows } from "@/components/ui/skeleton";
import table from "@/components/ui/table.module.css";
import { TextField } from "@/components/ui/text-field";
import { errorMessage } from "@/lib/api-error";
import { useCategories, useCreateCategory } from "../catalogue-queries";
import { CategoryRow } from "./category-row";
import styles from "./catalogue.module.css";

export function CategoryManager() {
    const categories = useCategories();
    const createCategory = useCreateCategory();
    const [name, setName] = useState("");
    const [error, setError] = useState("");

    async function handleAdd(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!name.trim() || createCategory.isPending) return;
        setError("");
        try {
            await createCategory.mutateAsync([name.trim()]);
            setName("");
        } catch (caught) {
            setError(errorMessage(caught));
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
                <Button
                    type="submit"
                    icon={Plus}
                    isLoading={createCategory.isPending}
                    disabled={!name.trim()}
                >
                    Add category
                </Button>
            </form>

            {error && <Alert>{error}</Alert>}

            {categories.isError ? (
                <Alert
                    action={
                        <Button variant="secondary" onClick={() => categories.refetch()}>
                            Retry
                        </Button>
                    }
                >
                    {errorMessage(categories.error)}
                </Alert>
            ) : (
                <div className={table.wrap}>
                    <table className={table.table} aria-busy={categories.isPending}>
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
                            {categories.isPending ? (
                                <SkeletonRows columns={3} rows={4} label="Loading categories" />
                            ) : categories.data.items.length === 0 ? (
                                <tr>
                                    <td colSpan={3} className={table.empty}>
                                        No categories yet.
                                    </td>
                                </tr>
                            ) : (
                                categories.data.items.map((category) => (
                                    <CategoryRow key={category.id} category={category} />
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
