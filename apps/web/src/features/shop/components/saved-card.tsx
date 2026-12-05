import Link from "next/link";
import type { SavedStyle } from "../saved-store";
import type { StyleCard } from "../shop-schemas";
import type { SavedCards } from "../use-saved-cards";
import { SaveHeart } from "./save-heart";
import { cardLinkClass, StyleCardBody } from "./style-card";
import styles from "./saved-sheet.module.css";

type SavedCardProps = {
    saved: SavedStyle;
    card: StyleCard | undefined;
    status: SavedCards["status"];
    onOpen: () => void;
};

/**
 * One saved style: the shop's card with today's price once it arrives, the
 * name and photo kept at save time until then, or a note when the style is
 * no longer on show. The heart removes it either way.
 */
export function SavedCard({ saved, card, status, onOpen }: SavedCardProps) {
    const isGone = status === "ready" && !card;
    return (
        <li className={styles.item}>
            {card ? (
                <Link href={`/styles/${card.slug}`} className={cardLinkClass} onClick={onOpen}>
                    <StyleCardBody card={card} />
                </Link>
            ) : isGone ? (
                <div className={styles.fallback} data-gone>
                    <SavedPhoto saved={saved} />
                    <span className={styles.name}>{saved.name}</span>
                    <span className={styles.gone}>No longer available</span>
                </div>
            ) : (
                <Link href={`/styles/${saved.slug}`} className={styles.fallback} onClick={onOpen}>
                    <SavedPhoto saved={saved} />
                    <span className={styles.name}>{saved.name}</span>
                    {status === "loading" && <span className={styles.pricePlaceholder} />}
                </Link>
            )}
            <SaveHeart style={saved} />
        </li>
    );
}

function SavedPhoto({ saved }: { saved: SavedStyle }) {
    return (
        <span className={styles.photo}>
            {saved.imageUrl && (
                // oxlint-disable-next-line nextjs/no-img-element -- Cloudinary thumbnail
                <img src={saved.imageUrl} alt="" loading="lazy" decoding="async" />
            )}
        </span>
    );
}
