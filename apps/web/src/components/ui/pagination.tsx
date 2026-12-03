import { ChevronLeft, ChevronRight } from "lucide-react";
import styles from "./pagination.module.css";

type PageItem = number | "gap";

/**
 * Page buttons with gaps: first, last, and a window around the current page.
 * 1 … 4 5 [6] 7 8 … 50. Short ranges show every page.
 */
export function pageItems(page: number, pageCount: number, window = 1): PageItem[] {
    if (pageCount <= 7) return Array.from({ length: pageCount }, (_, i) => i + 1);
    const start = Math.max(2, page - window);
    const end = Math.min(pageCount - 1, page + window);
    const items: PageItem[] = [1];
    if (start > 2) items.push("gap");
    for (let p = start; p <= end; p++) items.push(p);
    if (end < pageCount - 1) items.push("gap");
    items.push(pageCount);
    return items;
}

type PaginationProps = { page: number; pageCount: number; onChange: (page: number) => void };

export function Pagination({ page, pageCount, onChange }: PaginationProps) {
    if (pageCount <= 1) return null;
    return (
        <nav className={styles.pagination} aria-label="Pagination">
            <button
                type="button"
                className={styles.button}
                onClick={() => onChange(page - 1)}
                disabled={page <= 1}
                aria-label="Previous page"
            >
                <ChevronLeft size={18} aria-hidden />
            </button>
            {pageItems(page, pageCount).map((item, index) =>
                item === "gap" ? (
                    <span key={`gap-${index}`} className={styles.gap} aria-hidden>
                        …
                    </span>
                ) : (
                    <button
                        key={item}
                        type="button"
                        className={styles.button}
                        onClick={() => onChange(item)}
                        aria-current={item === page ? "page" : undefined}
                        aria-label={`Page ${item}`}
                    >
                        {item}
                    </button>
                ),
            )}
            <button
                type="button"
                className={styles.button}
                onClick={() => onChange(page + 1)}
                disabled={page >= pageCount}
                aria-label="Next page"
            >
                <ChevronRight size={18} aria-hidden />
            </button>
        </nav>
    );
}
