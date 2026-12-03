"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { Heart, Trash2, X } from "lucide-react";
import { removeSaved, useSaved } from "../saved-store";
import { useShop } from "../shop-context";
import rowStyles from "./bag-row.module.css";
import styles from "./bag-sheet.module.css";

/** Styles saved for later on this device. Same sheet as the bag. */
export function SavedSheet() {
    const { isSavedOpen, closeSaved } = useShop();
    const ref = useRef<HTMLDialogElement>(null);
    const saved = useSaved();

    useEffect(() => {
        const dialog = ref.current;
        if (!dialog) return;
        if (isSavedOpen && !dialog.open) dialog.showModal();
        if (!isSavedOpen && dialog.open) dialog.close();
    }, [isSavedOpen]);

    return (
        <dialog
            ref={ref}
            className={styles.sheet}
            aria-labelledby="saved-title"
            onClose={closeSaved}
            onClick={(event) => {
                if (event.target === event.currentTarget) closeSaved();
            }}
        >
            <div className={styles.panel}>
                <header className={styles.header}>
                    <h2 id="saved-title">Saved styles</h2>
                    <button
                        type="button"
                        className={styles.close}
                        onClick={closeSaved}
                        aria-label="Close saved styles"
                    >
                        <X size={20} aria-hidden />
                    </button>
                </header>

                {saved.length === 0 ? (
                    <div className={styles.empty}>
                        <Heart size={32} aria-hidden />
                        <p>Tap the heart on a style to keep it here.</p>
                        <button type="button" className={styles.secondary} onClick={closeSaved}>
                            Keep browsing
                        </button>
                    </div>
                ) : (
                    <ul className={styles.list}>
                        {saved.map((style) => (
                            <li key={style.slug} className={rowStyles.row}>
                                <span className={rowStyles.thumb}>
                                    {style.imageUrl && (
                                        // oxlint-disable-next-line nextjs/no-img-element -- Cloudinary thumbnail
                                        <img src={style.imageUrl} alt="" loading="lazy" />
                                    )}
                                </span>
                                <div className={rowStyles.info}>
                                    <Link
                                        href={`/styles/${style.slug}`}
                                        className={rowStyles.name}
                                        onClick={closeSaved}
                                    >
                                        {style.name}
                                    </Link>
                                </div>
                                <button
                                    type="button"
                                    className={rowStyles.remove}
                                    onClick={() => removeSaved(style.slug)}
                                    aria-label={`Remove ${style.name} from saved`}
                                >
                                    <Trash2 size={18} aria-hidden />
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </dialog>
    );
}
