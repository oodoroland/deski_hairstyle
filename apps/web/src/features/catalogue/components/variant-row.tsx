"use client";

import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatNaira } from "@/lib/money";
import { variantLabel, type Variant } from "../catalogue-schemas";
import { versionLabel } from "../variant-combinations";
import styles from "./variant-list.module.css";

type VariantRowProps = {
    variant: Variant;
    /** Options that differ between variants; shared ones are shown once above the list. */
    varyingNames: string[];
    /** Another variant or option form is open. */
    isLocked: boolean;
    onEdit: () => void;
};

/** One line per variant: what it is, price, stock, and a badge only when it is not just active. */
export function VariantRow({ variant, varyingNames, isLocked, onEdit }: VariantRowProps) {
    const fullLabel = variantLabel(variant.options);
    return (
        <article
            className={styles.row}
            aria-label={fullLabel}
            data-inactive={variant.isActive ? undefined : true}
        >
            <div className={styles.name}>
                <span className={styles.label}>{versionLabel(variant.options, varyingNames)}</span>
                <span className={styles.sku}>{variant.sku}</span>
            </div>
            <div className={styles.price}>
                <span className={styles.cellLabel} aria-hidden>
                    Price
                </span>
                {formatNaira(variant.priceKobo)}
                {variant.compareAtPriceKobo !== null && (
                    <s className={styles.oldPrice}>
                        <span className="visually-hidden">Old price </span>
                        {formatNaira(variant.compareAtPriceKobo)}
                    </s>
                )}
            </div>
            <div className={styles.stock}>
                <span className={styles.cellLabel} aria-hidden>
                    Stock
                </span>
                {variant.onHand}
                <span className="visually-hidden"> in stock</span>
            </div>
            <div className={styles.status}>
                {variant.isDefault && <span className={styles.badgeDefault}>Default</span>}
                {!variant.isActive && <span className={styles.badgeMuted}>Not on sale</span>}
            </div>
            <Button
                variant="secondary"
                size="sm"
                icon={Pencil}
                onClick={onEdit}
                disabled={isLocked}
                aria-label={`Edit ${fullLabel}`}
                className={styles.edit}
            >
                Edit
            </Button>
        </article>
    );
}
