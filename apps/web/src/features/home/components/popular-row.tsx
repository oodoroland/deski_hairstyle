"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { SaveHeart } from "@/features/shop/components/save-heart";
import { cardLinkClass, StyleCardBody } from "@/features/shop/components/style-card";
import type { StyleCard } from "@/features/shop/shop-schemas";
import { filterQuery, styleHref, type StyleFilter } from "@/features/shop/style-filter";
import { useRowScroll } from "@/features/shop/use-row-scroll";
import sectionStyles from "./home-section.module.css";
import styles from "./popular-row.module.css";
import { SectionHead } from "./section-head";

export type PopularTab = {
    key: "new-arrivals" | "best-sellers";
    label: string;
    styles: StyleCard[];
};

/**
 * The tab buttons pick the list, the arrows page through it on wide screens,
 * phones swipe. Each card opens its style within the same list, so swiping on
 * the style page moves through it.
 */
export function PopularRow({ tabs }: { tabs: [PopularTab, ...PopularTab[]] }) {
    const [activeKey, setActiveKey] = useState(tabs[0].key);
    const active = tabs.find((tab) => tab.key === activeKey) ?? tabs[0];
    const filter: StyleFilter = { kind: "collection", key: active.key };
    const rowRef = useRef<HTMLUListElement>(null);
    const row = useRowScroll(rowRef, active.styles);

    return (
        <section className={sectionStyles.section} aria-labelledby="popular-title">
            <SectionHead
                id="popular-title"
                title="Explore Our Styles"
                subtitle={
                    tabs.length > 1
                        ? "The newest wigs, and the ones customers love most."
                        : "The newest wigs in the shop."
                }
                link={{ href: `/styles${filterQuery(filter)}`, label: "View all" }}
            >
                {(row.canBack || row.canForward) && (
                    <div className={styles.pager}>
                        <button
                            type="button"
                            className={styles.page}
                            onClick={() => row.scrollBy(-1)}
                            disabled={!row.canBack}
                            aria-label="Scroll styles left"
                        >
                            <ChevronLeft size={18} aria-hidden />
                        </button>
                        <button
                            type="button"
                            className={styles.page}
                            onClick={() => row.scrollBy(1)}
                            disabled={!row.canForward}
                            aria-label="Scroll styles right"
                        >
                            <ChevronRight size={18} aria-hidden />
                        </button>
                    </div>
                )}
            </SectionHead>

            <div className={styles.tabs} role="group" aria-label="Show">
                {tabs.map((tab) => (
                    <button
                        key={tab.key}
                        type="button"
                        className={styles.tab}
                        aria-pressed={tab.key === active.key}
                        onClick={() => setActiveKey(tab.key)}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* A new list per tab: it starts at the first card. Reused cards would
                keep the browser's scroll snapped to where they were. */}
            <ul
                key={active.key}
                ref={rowRef}
                className={styles.row}
                aria-label={active.label}
                data-more-back={row.canBack || undefined}
                data-more-forward={row.canForward || undefined}
            >
                {active.styles.map((card) => (
                    <li key={card.slug} className={styles.item}>
                        <Link href={styleHref(card.slug, filter)} className={cardLinkClass}>
                            <StyleCardBody card={card} />
                        </Link>
                        <SaveHeart
                            style={{ slug: card.slug, name: card.name, imageUrl: card.imageUrl }}
                        />
                    </li>
                ))}
            </ul>
        </section>
    );
}
