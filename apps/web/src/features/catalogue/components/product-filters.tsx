"use client";

import { useEffect, useState } from "react";
import { FilterSelect, type FilterOption } from "@/components/ui/filter-select";
import { SearchField } from "@/components/ui/search-field";
import type { ProductFilters } from "../catalogue-api";
import { useCategories } from "../catalogue-queries";
import type { StockStatus } from "../catalogue-schemas";
import styles from "./product-filters.module.css";

const SEARCH_DELAY_MS = 300;

const STOCK_OPTIONS: FilterOption<StockStatus | "">[] = [
    { value: "", label: "All Status" },
    { value: "in", label: "In Stock" },
    { value: "low", label: "Low Stock" },
    { value: "out", label: "Out of Stock" },
];

type ProductFiltersBarProps = {
    filters: ProductFilters;
    onChange: (patch: Partial<ProductFilters>) => void;
};

/** Search (applied as you type, after a short pause), category and stock status. */
export function ProductFiltersBar({ filters, onChange }: ProductFiltersBarProps) {
    const categories = useCategories();
    const [search, setSearch] = useState(filters.q);
    const [appliedQuery, setAppliedQuery] = useState(filters.q);

    // Follow the URL when it changes from outside (back/forward, a shared link).
    // Adjusting state during render is React's pattern for "reset when a prop changes".
    if (filters.q !== appliedQuery) {
        setAppliedQuery(filters.q);
        setSearch(filters.q);
    }

    useEffect(() => {
        const query = search.trim();
        if (query === filters.q) return;
        const timer = setTimeout(() => onChange({ q: query }), SEARCH_DELAY_MS);
        return () => clearTimeout(timer);
    }, [search, filters.q, onChange]);

    return (
        <div className={styles.filters} role="search">
            <SearchField
                label="Search products"
                value={search}
                onChange={setSearch}
                placeholder="Search products or SKU (e.g. lace front, curly, BS-0042)"
                className={styles.search}
            />
            <FilterSelect
                label="Category"
                value={filters.categoryId}
                options={[
                    { value: "", label: "All Categories" },
                    ...(categories.data?.items ?? []).map((category) => ({
                        value: category.id,
                        label: category.name,
                    })),
                ]}
                onChange={(categoryId) => onChange({ categoryId })}
            />
            <FilterSelect
                label="Stock status"
                value={filters.status}
                options={STOCK_OPTIONS}
                onChange={(status) => onChange({ status })}
            />
        </div>
    );
}
