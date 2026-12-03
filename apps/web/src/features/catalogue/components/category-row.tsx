"use client";

import { useState, type FormEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import { Check, Pencil, Tag, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { TextField } from "@/components/ui/text-field";
import { errorMessage } from "@/lib/api-error";
import { useDeleteCategory, useRenameCategory } from "../catalogue-queries";
import type { Category } from "../catalogue-schemas";
import styles from "./categories.module.css";

/**
 * One category: its name, how many products use it (linking to them), and
 * rename in place. Delete is offered only when no products use it, which is
 * the only time the API allows it.
 */
export function CategoryRow({ category }: { category: Category }) {
    const renameCategory = useRenameCategory();
    const deleteCategory = useDeleteCategory();
    const confirm = useConfirm();
    const [isEditing, setIsEditing] = useState(false);
    const [name, setName] = useState(category.name);
    const failed = renameCategory.error;
    const count = category.productCount;

    function stopEditing() {
        setName(category.name);
        renameCategory.reset();
        setIsEditing(false);
    }

    function handleRename(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const next = name.trim();
        if (!next || next === category.name) return stopEditing();
        renameCategory.mutate([category.id, next], { onSuccess: () => setIsEditing(false) });
    }

    function handleKeyDown(event: KeyboardEvent<HTMLFormElement>) {
        if (event.key === "Escape") stopEditing();
    }

    async function handleDelete() {
        const confirmed = await confirm({
            title: `Delete "${category.name}"?`,
            message: "No products use it, so nothing else changes.",
            confirmLabel: "Delete category",
            tone: "danger",
        });
        if (!confirmed) return;
        try {
            await deleteCategory.mutateAsync([category.id]);
        } catch (caught) {
            await confirm({
                title: `"${category.name}" was not deleted`,
                message: errorMessage(caught),
                confirmLabel: "OK",
                cancelLabel: null,
                tone: "warning",
            });
        }
    }

    if (isEditing) {
        return (
            <li className={styles.row}>
                <form
                    className={styles.renameForm}
                    onSubmit={handleRename}
                    onKeyDown={handleKeyDown}
                >
                    <div className={styles.addInput}>
                        <TextField
                            label={`New name for ${category.name}`}
                            value={name}
                            onChange={(event) => setName(event.target.value)}
                            maxLength={120}
                            error={
                                renameCategory.error
                                    ? errorMessage(renameCategory.error)
                                    : undefined
                            }
                            autoFocus
                        />
                    </div>
                    <div className={styles.rowActions}>
                        <Button type="submit" icon={Check} isLoading={renameCategory.isPending}>
                            Save
                        </Button>
                        <Button variant="secondary" onClick={stopEditing}>
                            Cancel
                        </Button>
                    </div>
                </form>
            </li>
        );
    }

    return (
        <li className={styles.row}>
            <span className={styles.icon} aria-hidden>
                <Tag size={18} />
            </span>
            <div className={styles.rowText}>
                <p className={styles.name}>{category.name}</p>
                {count > 0 ? (
                    <Link
                        href={`/dashboard/products?category=${category.id}`}
                        className={styles.link}
                    >
                        {count} {count === 1 ? "product" : "products"}
                    </Link>
                ) : (
                    <p className={styles.muted}>No products yet</p>
                )}
                {failed && (
                    <p role="alert" className={styles.error}>
                        {errorMessage(failed)}
                    </p>
                )}
            </div>
            <div className={styles.rowActions}>
                <Button
                    variant="secondary"
                    size="sm"
                    icon={Pencil}
                    onClick={() => setIsEditing(true)}
                >
                    Rename
                </Button>
                {count === 0 && (
                    <Button
                        variant="secondary"
                        size="sm"
                        icon={Trash2}
                        onClick={handleDelete}
                        isLoading={deleteCategory.isPending}
                        className={styles.delete}
                        aria-label={`Delete ${category.name}`}
                    >
                        Delete
                    </Button>
                )}
            </div>
        </li>
    );
}
