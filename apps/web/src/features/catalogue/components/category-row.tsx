"use client";

import { useState, type FormEvent } from "react";
import { Check, Pencil, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { errorMessage } from "@/lib/api-error";
import { useDeleteCategory, useRenameCategory } from "../catalogue-queries";
import type { Category } from "../catalogue-schemas";
import styles from "./catalogue.module.css";

export function CategoryRow({ category }: { category: Category }) {
    const renameCategory = useRenameCategory();
    const deleteCategory = useDeleteCategory();
    const [isEditing, setIsEditing] = useState(false);
    const [name, setName] = useState(category.name);
    const [error, setError] = useState("");
    const isBusy = renameCategory.isPending || deleteCategory.isPending;

    async function run(action: () => Promise<unknown>) {
        setError("");
        try {
            await action();
            setIsEditing(false);
        } catch (caught) {
            setError(errorMessage(caught));
        }
    }

    function handleRename(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!name.trim() || name.trim() === category.name) return setIsEditing(false);
        void run(() => renameCategory.mutateAsync([category.id, name.trim()]));
    }

    function handleDelete() {
        if (!window.confirm(`Delete the category "${category.name}"?`)) return;
        void run(() => deleteCategory.mutateAsync([category.id]));
    }

    return (
        <tr>
            <td>
                {isEditing ? (
                    <form id={`rename-${category.id}`} onSubmit={handleRename}>
                        <TextField
                            label={`Rename ${category.name}`}
                            value={name}
                            onChange={(event) => setName(event.target.value)}
                            maxLength={120}
                            error={error}
                            autoFocus
                        />
                    </form>
                ) : (
                    <>
                        {category.name}
                        {error && (
                            <p role="alert" className={styles.muted}>
                                {error}
                            </p>
                        )}
                    </>
                )}
            </td>
            <td>{category.productCount}</td>
            <td>
                <div className={styles.actions}>
                    {isEditing ? (
                        <>
                            <Button
                                type="submit"
                                form={`rename-${category.id}`}
                                icon={Check}
                                isLoading={isBusy}
                            >
                                Save
                            </Button>
                            <Button
                                variant="secondary"
                                icon={X}
                                onClick={() => {
                                    setName(category.name);
                                    setError("");
                                    setIsEditing(false);
                                }}
                            >
                                Cancel
                            </Button>
                        </>
                    ) : (
                        <>
                            <Button
                                variant="secondary"
                                icon={Pencil}
                                onClick={() => setIsEditing(true)}
                            >
                                Rename
                            </Button>
                            <Button
                                variant="danger"
                                icon={Trash2}
                                onClick={handleDelete}
                                isLoading={isBusy}
                                aria-label={`Delete ${category.name}`}
                            >
                                Delete
                            </Button>
                        </>
                    )}
                </div>
            </td>
        </tr>
    );
}
