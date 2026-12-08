"use client";

import { X } from "lucide-react";
import { SearchField } from "@/components/ui/search-field";
import { useDebouncedSearch } from "@/features/orders/components/use-debounced-search";
import { useStyleSearch } from "../review-queries";
import styles from "./reviews.module.css";

export type PickedStyle = { id: string; name: string };
const SHOWN = 6;

/** Optional: the style the customer bought, so the review can point to it. */
export function StylePicker({
    value,
    onChange,
}: {
    value: PickedStyle | null;
    onChange: (style: PickedStyle | null) => void;
}) {
    const { search, setSearch, query } = useDebouncedSearch();
    const results = useStyleSearch(value ? "" : query);

    if (value) {
        return (
            <div className={styles.field}>
                <span className={styles.fieldLabel}>Style they bought</span>
                <span className={styles.picked}>
                    {value.name}
                    <button
                        type="button"
                        className={styles.iconButton}
                        onClick={() => onChange(null)}
                        aria-label={`Remove ${value.name}`}
                    >
                        <X size={16} aria-hidden />
                    </button>
                </span>
            </div>
        );
    }

    const items = (results.data?.items ?? []).slice(0, SHOWN);
    return (
        <div className={styles.field}>
            <span className={styles.fieldLabel} aria-hidden>
                Style they bought (optional)
            </span>
            <SearchField
                label="Style they bought (optional)"
                value={search}
                onChange={setSearch}
                placeholder="Find a style, e.g. body wave"
            />
            {query && (
                <ul
                    className={styles.results}
                    aria-label="Matching styles"
                    aria-busy={results.isFetching}
                >
                    {items.length === 0 && !results.isFetching && (
                        <li className={styles.noResults}>No styles match "{query}".</li>
                    )}
                    {items.map((item) => (
                        <li key={item.id}>
                            <button
                                type="button"
                                className={styles.result}
                                onClick={() => {
                                    onChange({ id: item.id, name: item.name });
                                    setSearch("");
                                }}
                            >
                                {item.name}
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
