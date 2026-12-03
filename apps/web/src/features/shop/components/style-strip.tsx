"use client";

import { useEffect, useRef, type MouseEvent } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { styleHref, type StyleFilter } from "../style-filter";
import { useRowScroll } from "../use-row-scroll";
import type { ShowroomList } from "../use-showroom";
import { cardLinkClass, StyleCardBody } from "./style-card";
import styles from "./style-strip.module.css";

type StyleStripProps = {
    title: string;
    list: ShowroomList;
    filter: StyleFilter;
    activeSlug: string | null;
    onPick: (slug: string) => void;
    onPrefetch: (slug: string) => void;
    onRetry: () => void;
};

/** A plain click swaps the style in place; opening in a new tab still works. */
const isPlainClick = (event: MouseEvent) =>
    event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

/**
 * The styles in the current list, the one on the stage marked. Choosing one
 * swaps it onto the stage; the row scrolls to keep the chosen one in view.
 */
export function StyleStrip(props: StyleStripProps) {
    const { title, list, filter, activeSlug, onPick, onPrefetch, onRetry } = props;
    const listRef = useRef<HTMLUListElement>(null);

    useEffect(() => {
        const row = listRef.current;
        const card = row?.querySelector<HTMLElement>("[aria-current]")?.parentElement;
        if (!row || !card) return;
        const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        // Scrolls the row only, never the page.
        row.scrollTo({
            left: card.offsetLeft - (row.clientWidth - card.clientWidth) / 2,
            behavior: smooth ? "smooth" : "auto",
        });
    }, [activeSlug, list.status]);

    const count = list.status === "ready" ? list.styles.length : null;
    const row = useRowScroll(listRef, list.status === "ready" ? list.styles : null);

    return (
        <section
            className={styles.section}
            aria-labelledby="strip-title"
            data-cards={
                list.status === "loading" || (list.status === "ready" && list.styles.length > 0)
                    ? true
                    : undefined
            }
        >
            <div className={styles.head}>
                <h2 id="strip-title" className={styles.title}>
                    {title}
                    {count !== null && <span className={styles.count}>({count})</span>}
                </h2>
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
            </div>

            {list.status === "error" && (
                <p className={styles.message} role="alert">
                    We could not load these styles.
                    <button type="button" className={styles.retry} onClick={onRetry}>
                        Try again
                    </button>
                </p>
            )}

            {list.status === "ready" && list.styles.length === 0 && (
                <p className={styles.message}>
                    No styles here yet.
                    <Link href="/styles" className={styles.retry}>
                        See all styles
                    </Link>
                </p>
            )}

            {list.status === "loading" && (
                <ul className={styles.list} aria-hidden>
                    {Array.from({ length: 8 }, (_, i) => (
                        <li key={i}>
                            <div className={styles.skeleton} />
                        </li>
                    ))}
                </ul>
            )}

            {list.status === "ready" && list.styles.length > 0 && (
                <ul
                    ref={listRef}
                    className={styles.list}
                    data-more-back={row.canBack || undefined}
                    data-more-forward={row.canForward || undefined}
                >
                    {list.styles.map((card) => (
                        <li key={card.slug}>
                            <a
                                href={styleHref(card.slug, filter)}
                                className={cardLinkClass}
                                aria-current={card.slug === activeSlug || undefined}
                                onPointerEnter={() => onPrefetch(card.slug)}
                                onClick={(event) => {
                                    if (!isPlainClick(event)) return;
                                    event.preventDefault();
                                    onPick(card.slug);
                                }}
                            >
                                <StyleCardBody card={card} />
                            </a>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
