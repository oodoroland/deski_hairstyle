"use client";

import { useState } from "react";
import { ListPlus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Product, Variant } from "../catalogue-schemas";
import { MAX_OPTIONS, splitShared } from "../variant-combinations";
import { AddOptionForm } from "./add-option-form";
import { VariantForm } from "./variant-form";
import { VariantRow } from "./variant-row";
import styles from "./catalogue.module.css";
import list from "./variant-list.module.css";

type Open = { kind: "edit"; variant: Variant } | { kind: "new" } | { kind: "option" } | null;

/**
 * The product's variants, one line each. Options every variant shares are
 * shown once; the column heading names the ones that differ. Variants are
 * deactivated rather than deleted: future orders reference them.
 */
export function VariantList({ product }: { product: Product }) {
    const [open, setOpen] = useState<Open>(null);
    const close = () => setOpen(null);
    const { shared, varying } = splitShared(product.options);
    const varyingNames = varying.map((option) => option.name);
    const isSingle = product.options.length === 0;

    return (
        <section className={styles.stack}>
            <div className={styles.row}>
                <h2 className={styles.sectionTitle}>Variants</h2>
                <div className={`${styles.actions} ${styles.pushRight}`}>
                    {!isSingle && product.options.length < MAX_OPTIONS && (
                        <Button
                            variant="secondary"
                            icon={ListPlus}
                            onClick={() => setOpen({ kind: "option" })}
                            disabled={open !== null}
                        >
                            Add option
                        </Button>
                    )}
                    <Button
                        icon={Plus}
                        onClick={() => setOpen(isSingle ? { kind: "option" } : { kind: "new" })}
                        disabled={open !== null}
                    >
                        {isSingle ? "Add versions" : "Add variant"}
                    </Button>
                </div>
            </div>

            {shared.length > 0 && (
                <p className={list.shared}>
                    Same for all:{" "}
                    {shared.map((option) => (
                        <span key={option.name} className={list.sharedTag}>
                            <span className={list.sharedName}>{option.name}</span>
                            {option.values[0]}
                        </span>
                    ))}
                </p>
            )}

            <div className={list.list}>
                <div className={list.columns} aria-hidden>
                    <span>{varyingNames.join(" · ") || "Variant"}</span>
                    <span>Price</span>
                    <span>Stock</span>
                    <span />
                    <span />
                </div>
                {product.variants.map((variant) => (
                    <VariantRow
                        key={variant.id}
                        variant={variant}
                        varyingNames={varyingNames}
                        isLocked={open !== null}
                        onEdit={() => setOpen({ kind: "edit", variant })}
                    />
                ))}
            </div>

            {open?.kind === "option" && (
                <AddOptionForm
                    productId={product.id}
                    variantCount={product.variants.length}
                    onSaved={close}
                    onCancel={close}
                />
            )}
            {(open?.kind === "new" || open?.kind === "edit") && (
                <VariantForm
                    key={open.kind === "edit" ? open.variant.id : "new"}
                    productId={product.id}
                    definitions={product.options}
                    {...(open.kind === "edit" ? { variant: open.variant } : {})}
                    onSaved={close}
                    onCancel={close}
                />
            )}
        </section>
    );
}
