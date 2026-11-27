"use client";

import { useState, type FormEvent } from "react";
import { Check, Pencil, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { errorMessage } from "@/lib/api-error";
import { deleteCategory, renameCategory } from "../catalogue-api";
import type { Category } from "../catalogue-schemas";
import styles from "./catalogue.module.css";

type CategoryRowProps = { category: Category; onChanged: () => void };

export function CategoryRow({ category, onChanged }: CategoryRowProps) {
    const [isEditing, setIsEditing] = useState(false);
    const [name, setName] = useState(category.name);
    const [error, setError] = useState("");
    const [isBusy, setIsBusy] = useState(false);

    async function run(action: () => Promise<unknown>) {
        setIsBusy(true);
        setError("");
        try {
            await action();
            setIsEditing(false);
            onChanged();
        } catch (caught) {
            setError(errorMessage(caught));
        } finally {
            setIsBusy(false);
        }
    }

    function handleRename(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!name.trim() || name.trim() === category.name) return setIsEditing(false);
        void run(() => renameCategory(category.id, name.trim()));
    }

    function handleDelete() {
        if (!window.confirm(`Delete the category "${category.name}"?`)) return;
        void run(() => deleteCategory(category.id));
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
