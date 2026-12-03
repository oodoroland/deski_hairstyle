import { ImageOff, Play } from "lucide-react";
import { priceLabel } from "../price-label";
import type { StyleCard as Card } from "../shop-schemas";
import styles from "./style-card.module.css";

/** The link class a card's wrapper uses, so hover and focus reach the photo. */
export const cardLinkClass = styles.card;

/**
 * Photo, name and price of one style: in the grid and in the strip. `eager`
 * for the first cards on screen, so they do not wait for layout.
 */
export function StyleCardBody({ card, eager = false }: { card: Card; eager?: boolean }) {
    return (
        <>
            <span className={styles.imageBox}>
                {card.imageUrl ? (
                    // oxlint-disable-next-line nextjs/no-img-element -- Cloudinary sizes, compresses and watermarks it
                    <img
                        src={card.imageUrl}
                        alt=""
                        loading={eager ? "eager" : "lazy"}
                        decoding="async"
                        width={480}
                        height={600}
                    />
                ) : (
                    <ImageOff size={22} className={styles.noPhoto} aria-hidden />
                )}
                {!card.inStock && <span className={styles.badge}>Sold out</span>}
                {card.hasVideo && (
                    <span className={styles.playBadge} aria-hidden>
                        <Play size={12} fill="currentColor" />
                    </span>
                )}
            </span>
            <span className={styles.name}>{card.name}</span>
            <span className={styles.price}>{priceLabel(card.price)}</span>
        </>
    );
}
