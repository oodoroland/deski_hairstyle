"use client";

import { Heart, ShoppingBag } from "lucide-react";
import { useBag } from "../bag/bag-store";
import { useSaved } from "../saved-store";
import { useShop } from "../shop-context";
import styles from "./shop-header.module.css";

/** Logo, saved styles and the bag, in a bar that stays at the top. */
export function ShopHeader() {
    const { shop, openBag, openSaved } = useShop();
    const count = useBag().reduce((sum, line) => sum + line.quantity, 0);
    const savedCount = useSaved().length;

    return (
        <header className={styles.header}>
            <div className={styles.brand}>
                {shop.logoUrl ? (
                    // oxlint-disable-next-line nextjs/no-img-element -- Cloudinary already sizes and compresses it
                    <img src={shop.logoUrl} alt="" className={styles.logo} />
                ) : null}
                <span className={styles.name}>{shop.name}</span>
            </div>
            <div className={styles.actions}>
                <button
                    type="button"
                    className={styles.action}
                    onClick={openSaved}
                    aria-label={savedCount ? `Saved styles, ${savedCount}` : "Saved styles, none"}
                >
                    <Heart size={20} aria-hidden />
                    <span className={styles.actionText}>Saved</span>
                    {savedCount > 0 && (
                        <span className={styles.count} aria-hidden>
                            {savedCount}
                        </span>
                    )}
                </button>
                <button
                    type="button"
                    className={styles.action}
                    onClick={openBag}
                    aria-label={
                        count ? `Bag, ${count} ${count === 1 ? "item" : "items"}` : "Bag, empty"
                    }
                >
                    <ShoppingBag size={20} aria-hidden />
                    <span className={styles.actionText}>Bag</span>
                    {count > 0 && (
                        <span className={styles.count} aria-hidden>
                            {count}
                        </span>
                    )}
                </button>
            </div>
        </header>
    );
}
