"use client";

import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SearchField } from "@/components/ui/search-field";
import { variantLabel } from "@/features/catalogue/catalogue-schemas";
import { useStockSearch } from "@/features/inventory/inventory-queries";
import { formatNaira } from "@/lib/money";
import type { OrderLine } from "../use-order-form";
import { useDebouncedSearch } from "./use-debounced-search";
import styles from "./orders.module.css";

const SHOWN = 8;

type ItemPickerProps = {
    added: string[];
    onAdd: (line: Omit<OrderLine, "quantity">) => void;
};

/** Find an item by product name or SKU and add it. Shows what can still be sold. */
export function ItemPicker({ added, onAdd }: ItemPickerProps) {
    const { search, setSearch, query } = useDebouncedSearch();
    const results = useStockSearch(query);
    // What can be sold first; sold-out items stay visible so "why can't I find it" has an answer.
    const items = (results.data?.items ?? [])
        .filter((item) => item.isActive)
        .sort((a, b) => Number(b.available > 0) - Number(a.available > 0))
        .slice(0, SHOWN);

    return (
        <div className={styles.picker}>
            <SearchField
                label="Find an item to add"
                value={search}
                onChange={setSearch}
                placeholder="Product name or SKU, e.g. bone straight, BS-0042"
            />
            {query && (
                <ul
                    className={styles.results}
                    aria-label="Matching items"
                    aria-busy={results.isFetching}
                >
                    {items.length === 0 && !results.isFetching && (
                        <li className={styles.noResults}>No items on sale match "{query}".</li>
                    )}
                    {items.map((item) => {
                        const label = variantLabel(item.options);
                        const isAdded = added.includes(item.variantId);
                        return (
                            <li key={item.variantId} className={styles.result}>
                                <div className={styles.resultName}>
                                    <span className={styles.strong}>{item.productName}</span>
                                    <span className={styles.muted}>
                                        {label} · {item.sku}
                                    </span>
                                </div>
                                <span className={styles.resultPrice}>
                                    {formatNaira(item.priceKobo)}
                                </span>
                                <span
                                    className={item.available > 0 ? styles.muted : styles.soldOut}
                                >
                                    {item.available > 0
                                        ? `${item.available} available`
                                        : "None available"}
                                </span>
                                <Button
                                    variant="secondary"
                                    size="sm"
                                    icon={Plus}
                                    disabled={isAdded || item.available === 0}
                                    onClick={() =>
                                        onAdd({
                                            variantId: item.variantId,
                                            productName: item.productName,
                                            variantLabel: label,
                                            sku: item.sku,
                                            priceKobo: item.priceKobo,
                                            available: item.available,
                                        })
                                    }
                                    aria-label={`Add ${item.productName} (${label})`}
                                >
                                    {isAdded ? "Added" : "Add"}
                                </Button>
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
}
