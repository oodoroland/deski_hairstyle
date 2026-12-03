"use client";

import { Heart } from "lucide-react";
import { toggleSaved, useSaved, type SavedStyle } from "../saved-store";
import styles from "./save-heart.module.css";

/**
 * Save or unsave a style from its card. Sits over the card's photo, beside
 * the card's link rather than inside it, so tapping it never opens the style.
 */
export function SaveHeart({ style }: { style: SavedStyle }) {
    const isSaved = useSaved().some((s) => s.slug === style.slug);
    return (
        <button
            type="button"
            className={styles.heart}
            onClick={() => toggleSaved(style)}
            aria-pressed={isSaved}
            aria-label={isSaved ? `Remove ${style.name} from saved` : `Save ${style.name}`}
        >
            <Heart size={18} fill={isSaved ? "currentColor" : "none"} aria-hidden />
        </button>
    );
}
