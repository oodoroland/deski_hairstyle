"use client";

import Link from "next/link";
import { Heart, Menu, ShoppingBag } from "lucide-react";
import { useBag } from "../bag/bag-store";
import { useSaved } from "../saved-store";
import { useShop } from "../shop-context";
import { headerLinks } from "../shop-links";
import { ShopNav } from "./shop-nav";
import styles from "./shop-header.module.css";

/**
 * A bar that stays at the top: the menu (phones), the shop's logo, or its
 * name when it has none (home),
 * its links (wide screens), saved styles and the bag.
 */
export function ShopHeader() {
    const { shop, openBag, openSaved, openMenu } = useShop();
    const count = useBag().reduce((sum, line) => sum + line.quantity, 0);
    const savedCount = useSaved().length;

    return (
        <header className={styles.header}>
            <div className={styles.start}>
                <button
                    type="button"
                    className={styles.menu}
                    onClick={openMenu}
                    aria-label="Open menu"
                >
                    <Menu size={22} aria-hidden />
                </button>
                <Link href="/" className={styles.brand}>
                    {shop.logoUrl ? (
                        // oxlint-disable-next-line nextjs/no-img-element -- Cloudinary already sizes and compresses it
                        <img
                            src={shop.logoUrl}
                            alt={shop.name}
                            className={styles.logo}
                            fetchPriority="high"
                        />
                    ) : (
                        <span className={styles.name}>{shop.name}</span>
                    )}
                </Link>
            </div>
            <ShopNav links={headerLinks(shop)} />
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
