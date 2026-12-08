import { listStyles } from "@/features/shop/shop-api";
import sectionStyles from "./home-section.module.css";
import { PopularRow, type PopularTab } from "./popular-row";
import styles from "./popular-row.module.css";

/** Enough to fill two screens of the row; the rest is one tap away in the grid. */
const PER_TAB = 12;

/**
 * New arrivals and best sellers, one tab at a time. Both lists come with the
 * page, so switching tabs needs no request. A tab with no styles is left out
 * (best sellers until the first completed sale); with none in either, the
 * section is.
 */
export async function PopularStyles() {
    const [newest, bestSellers] = await Promise.all([
        listStyles({ kind: "collection", key: "new-arrivals" }),
        listStyles({ kind: "collection", key: "best-sellers" }),
    ]);
    const tabs: PopularTab[] = [
        { key: "new-arrivals" as const, label: "New arrivals", styles: newest },
        { key: "best-sellers" as const, label: "Best sellers", styles: bestSellers },
    ]
        .filter((tab) => tab.styles.length > 0)
        .map((tab) => ({ ...tab, styles: tab.styles.slice(0, PER_TAB) }));

    const [first, ...rest] = tabs;
    if (!first) return null;
    return <PopularRow tabs={[first, ...rest]} />;
}

/** Holds the section's space while its data loads, so the page does not jump. */
export function PopularStylesPlaceholder() {
    return (
        <div className={sectionStyles.section} aria-hidden>
            <div className={styles.placeholderHead} />
            <ul className={styles.row}>
                {Array.from({ length: 6 }, (_, i) => (
                    <li key={i}>
                        <div className={styles.placeholderCard} />
                    </li>
                ))}
            </ul>
        </div>
    );
}
