import { ImageOff, Play } from "lucide-react";
import { formatNaira } from "@/lib/money";
import { lengthLabel } from "../length-label";
import { priceLabel } from "../price-label";
import type { StyleCard as Card } from "../shop-schemas";
import styles from "./style-card.module.css";

/** The link class a card's wrapper uses, so hover and focus reach the photo. */
export const cardLinkClass = styles.card;

/** Whole percent off the old price, or null when the style is not on sale. */
function percentOff(card: Card): number | null {
    if (!card.price || !card.compareAtKobo) return null;
    const off = Math.round((1 - card.price.minKobo / card.compareAtKobo) * 100);
    return off > 0 ? off : null;
}

/** One badge on the photo, the most useful first: sold out, then the sale, then new. */
function Badge({ card, off }: { card: Card; off: number | null }) {
    if (!card.inStock) return <span className={styles.badge}>Sold out</span>;
    if (off !== null)
        return <span className={`${styles.badge} ${styles.saleBadge}`}>{off}% off</span>;
    if (card.isNew) return <span className={`${styles.badge} ${styles.newBadge}`}>New</span>;
    return null;
}

/**
 * Photo, name and price of one style, then the lengths it comes in, which a
 * shopper checks before opening it. `eager` for the first cards on screen, so
 * they do not wait for layout.
 */
export function StyleCardBody({ card, eager = false }: { card: Card; eager?: boolean }) {
    const off = percentOff(card);
    const lengths = lengthLabel(card.lengths);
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
                <Badge card={card} off={off} />
                {card.hasVideo && (
                    <span className={styles.videoBadge}>
                        <Play size={11} fill="currentColor" aria-hidden />
                        Watch video
                    </span>
                )}
            </span>
            <span className={styles.name}>{card.name}</span>
            <span className={styles.price}>
                <span className={off !== null ? styles.salePrice : undefined}>
                    {priceLabel(card.price)}
                </span>
                {off !== null && (
                    <s className={styles.was}>
                        <span className="visually-hidden">Was </span>
                        {formatNaira(card.compareAtKobo!)}
                    </s>
                )}
            </span>
            {lengths && <span className={styles.meta}>{lengths}</span>}
        </>
    );
}
