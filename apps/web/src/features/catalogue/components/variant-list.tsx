"use client";

import { useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api-error";
import { formatNaira } from "@/lib/money";
import { updateVariant } from "../catalogue-api";
import { variantLabel, type Product, type Variant } from "../catalogue-schemas";
import { VariantForm } from "./variant-form";
import styles from "./catalogue.module.css";

type VariantListProps = { product: Product; onChanged: () => void };

/** Variants are deactivated rather than deleted: future orders reference them. */
export function VariantList({ product, onChanged }: VariantListProps) {
    const [editing, setEditing] = useState<Variant | "new" | null>(null);
    const [busyId, setBusyId] = useState<string | null>(null);
    const [error, setError] = useState("");

    async function change(variant: Variant, changes: { isActive?: boolean; isDefault?: true }) {
        setBusyId(variant.id);
        setError("");
        try {
            await updateVariant(product.id, variant.id, changes);
            onChanged();
        } catch (caught) {
            setError(errorMessage(caught));
        } finally {
            setBusyId(null);
        }
    }

    function handleSaved() {
        setEditing(null);
        onChanged();
    }

    return (
        <section className={styles.stack}>
            <div className={styles.row}>
                <h2 className={styles.sectionTitle}>Variants</h2>
                <Button
                    icon={Plus}
                    className={styles.pushRight}
                    onClick={() => setEditing("new")}
                    disabled={editing !== null}
                >
                    Add variant
                </Button>
            </div>
            {error && <Alert>{error}</Alert>}
            <div className={styles.tableWrap}>
                <table className={styles.table}>
                    <thead>
                        <tr>
                            <th scope="col">Variant</th>
                            <th scope="col">SKU</th>
                            <th scope="col">Price</th>
                            <th scope="col">Status</th>
                            <th scope="col">
                                <span className="visually-hidden">Actions</span>
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {product.variants.map((variant) => {
                            const label = variantLabel(variant.options);
                            const isBusy = busyId === variant.id;
                            return (
                                <tr key={variant.id}>
                                    <td>{label}</td>
                                    <td className={styles.muted}>{variant.sku}</td>
                                    <td>
                                        {formatNaira(variant.priceKobo)}
                                        {variant.compareAtPriceKobo !== null && (
                                            <s className={styles.oldPrice}>
                                                <span className="visually-hidden">Old price </span>
                                                {formatNaira(variant.compareAtPriceKobo)}
                                            </s>
                                        )}
                                    </td>
                                    <td>
                                        {variant.isDefault && (
                                            <span className={styles.badge}>Default</span>
                                        )}
                                        {!variant.isActive && (
                                            <span
                                                className={`${styles.badge} ${styles.badgeMuted}`}
                                            >
                                                Inactive
                                            </span>
                                        )}
                                    </td>
                                    <td>
                                        <div className={styles.actions}>
                                            <Button
                                                variant="secondary"
                                                icon={Pencil}
                                                aria-label={`Edit ${label}`}
                                                onClick={() => setEditing(variant)}
                                                disabled={editing !== null}
                                            />
                                            {variant.isActive && !variant.isDefault && (
                                                <Button
                                                    variant="secondary"
                                                    isLoading={isBusy}
                                                    onClick={() =>
                                                        change(variant, { isDefault: true })
                                                    }
                                                >
                                                    Make default
                                                </Button>
                                            )}
                                            {!variant.isDefault && (
                                                <Button
                                                    variant="secondary"
                                                    isLoading={isBusy}
                                                    onClick={() =>
                                                        change(variant, {
                                                            isActive: !variant.isActive,
                                                        })
                                                    }
                                                >
                                                    {variant.isActive ? "Deactivate" : "Activate"}
                                                </Button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
            {editing !== null && (
                <VariantForm
                    key={editing === "new" ? "new" : editing.id}
                    productId={product.id}
                    {...(editing === "new" ? {} : { variant: editing })}
                    onSaved={handleSaved}
                    onCancel={() => setEditing(null)}
                />
            )}
        </section>
    );
}
