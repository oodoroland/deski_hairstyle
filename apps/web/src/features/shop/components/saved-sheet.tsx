"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { Heart, X } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
import { savedMessage, whatsAppLink } from "../order-message";
import { useSaved } from "../saved-store";
import { useShop } from "../shop-context";
import { usePageUrl } from "../use-page-url";
import { useSavedCards } from "../use-saved-cards";
import { SavedCard } from "./saved-card";
import sheetStyles from "./bag-sheet.module.css";
import styles from "./saved-sheet.module.css";

/**
 * Styles saved for later on this device, as the shop's cards with today's
 * price and stock, two across. Opening one leads to choosing a length and
 * buying; a shopper still weighing them up can send the list to the shop on
 * WhatsApp. Same sheet as the bag.
 */
export function SavedSheet() {
    const { shop, isSavedOpen, closeSaved } = useShop();
    const ref = useRef<HTMLDialogElement>(null);
    const saved = useSaved();
    const cards = useSavedCards(saved, isSavedOpen);
    const origin = usePageUrl("");

    useEffect(() => {
        const dialog = ref.current;
        if (!dialog) return;
        if (isSavedOpen && !dialog.open) dialog.showModal();
        if (!isSavedOpen && dialog.open) dialog.close();
    }, [isSavedOpen]);

    const onShow = cards.status === "ready" ? saved.filter((s) => cards.bySlug.has(s.slug)) : saved;
    const message = savedMessage(
        shop.name,
        onShow.map((style) => ({ name: style.name, url: `${origin}/styles/${style.slug}` })),
    );

    return (
        <dialog
            ref={ref}
            className={sheetStyles.sheet}
            aria-labelledby="saved-title"
            onClose={closeSaved}
            onClick={(event) => {
                if (event.target === event.currentTarget) closeSaved();
            }}
        >
            <div className={sheetStyles.panel}>
                <header className={sheetStyles.header}>
                    <div className={styles.heading}>
                        <h2 id="saved-title">
                            Saved styles
                            {saved.length > 0 && (
                                <span className={styles.count}>({saved.length})</span>
                            )}
                        </h2>
                        {saved.length > 0 && <p>Kept on this device.</p>}
                    </div>
                    <button
                        type="button"
                        className={sheetStyles.close}
                        onClick={closeSaved}
                        aria-label="Close saved styles"
                    >
                        <X size={20} aria-hidden />
                    </button>
                </header>

                {saved.length === 0 ? (
                    <div className={styles.empty}>
                        <span className={styles.emptyIcon}>
                            <Heart size={28} aria-hidden />
                        </span>
                        <h3>No saved styles yet</h3>
                        <p>Tap the heart on any style to keep it here and compare later.</p>
                        <Link href="/styles" className={sheetStyles.primary} onClick={closeSaved}>
                            Browse styles
                        </Link>
                    </div>
                ) : (
                    <>
                        {cards.status === "error" && (
                            <p className={sheetStyles.problem} role="alert">
                                We could not load today&apos;s prices. Check your connection and
                                open this list again.
                            </p>
                        )}
                        <ul className={styles.grid}>
                            {saved.map((style) => (
                                <SavedCard
                                    key={style.slug}
                                    saved={style}
                                    card={
                                        cards.status === "ready"
                                            ? cards.bySlug.get(style.slug)
                                            : undefined
                                    }
                                    status={cards.status}
                                    onOpen={closeSaved}
                                />
                            ))}
                        </ul>

                        {shop.whatsappPhone && onShow.length > 0 && (
                            <footer className={sheetStyles.footer}>
                                <a
                                    className={sheetStyles.secondary}
                                    href={whatsAppLink(shop.whatsappPhone, message)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    <WhatsAppIcon size={20} />
                                    Ask us on WhatsApp
                                </a>
                                <p className={sheetStyles.note}>
                                    Open a style to choose your length and buy.
                                </p>
                            </footer>
                        )}
                    </>
                )}
            </div>
        </dialog>
    );
}
