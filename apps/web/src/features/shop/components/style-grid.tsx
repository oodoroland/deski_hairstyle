"use client";

import Link, { useLinkStatus } from "next/link";
import { Loader2 } from "lucide-react";
import { useMemo } from "react";
import { markOpenedFromGrid } from "../grid-return";
import { useShop } from "../shop-context";
import type { StyleCard } from "../shop-schemas";
import { filterQuery, styleHref, type StyleFilter } from "../style-filter";
import { SaveHeart } from "./save-heart";
import { StyleAdvice } from "./style-advice";
import { cardLinkClass, StyleCardBody } from "./style-card";
import { filterChoices, filterLabel, StyleFilters } from "./style-filters";
import styles from "./style-grid.module.css";

/** Over the tapped card while its page loads. Must sit inside the Link. */
function OpeningSpinner() {
    const { pending } = useLinkStatus();
    if (!pending) return null;
    return (
        <span className={styles.opening} role="status" aria-label="Opening style">
            <Loader2 size={22} aria-hidden />
        </span>
    );
}

type StyleGridProps = { filter: StyleFilter; styles: StyleCard[] };

/**
 * Every style in the chosen list at a glance. Opening one shows it on the
 * style page, where swiping moves through this same list.
 */
export function StyleGrid({ filter, styles: cards }: StyleGridProps) {
    const { shop } = useShop();
    const choices = useMemo(() => filterChoices(shop), [shop]);
    const title = filterLabel(choices, filter);

    return (
        <main className={styles.page}>
            <aside className={styles.side}>
                <StyleFilters choices={choices} active={filter} />
                <StyleAdvice whatsappPhone={shop.whatsappPhone} />
            </aside>

            <section className={styles.results} aria-labelledby="results-title">
                <h2 id="results-title" className={styles.title}>
                    {title}
                    <span className={styles.count}>
                        {cards.length} {cards.length === 1 ? "style" : "styles"}
                    </span>
                </h2>

                {cards.length === 0 ? (
                    <div className={styles.empty}>
                        <p>No styles here yet.</p>
                        {filter.kind !== "all" && (
                            <Link href="/styles" className={styles.emptyLink}>
                                See all styles
                            </Link>
                        )}
                    </div>
                ) : (
                    <ul className={styles.grid}>
                        {cards.map((card, index) => (
                            <li key={card.slug}>
                                <Link
                                    href={styleHref(card.slug, filter)}
                                    className={cardLinkClass}
                                    onClick={() => markOpenedFromGrid(filterQuery(filter))}
                                >
                                    <StyleCardBody card={card} eager={index < 4} />
                                    <OpeningSpinner />
                                </Link>
                                <SaveHeart
                                    style={{
                                        slug: card.slug,
                                        name: card.name,
                                        imageUrl: card.imageUrl,
                                    }}
                                />
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        </main>
    );
}
