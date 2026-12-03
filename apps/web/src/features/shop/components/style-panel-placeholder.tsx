import { priceLabel } from "../price-label";
import type { StyleCard } from "../shop-schemas";
import styles from "./style-panel.module.css";

type StylePanelPlaceholderProps = {
    card: StyleCard | undefined;
    failed: boolean;
    onRetry: () => void;
};

/**
 * What the panel shows while a style's details are on their way: the name and
 * price from its card, so the swap feels instant, and the rest held in place.
 */
export function StylePanelPlaceholder({ card, failed, onRetry }: StylePanelPlaceholderProps) {
    return (
        <section className={styles.panel} aria-labelledby="style-name" aria-busy={!failed}>
            <h1 id="style-name" className={styles.name}>
                {card?.name ?? "Loading style"}
            </h1>
            {card?.price && <span className={styles.price}>{priceLabel(card.price)}</span>}
            {failed ? (
                <p className={styles.loadError} role="alert">
                    We could not load this style.
                    <button type="button" className={styles.secondary} onClick={onRetry}>
                        Try again
                    </button>
                </p>
            ) : (
                <div className={styles.skeleton} aria-hidden>
                    <span />
                    <span />
                    <span />
                </div>
            )}
        </section>
    );
}
