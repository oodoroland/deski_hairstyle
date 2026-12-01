"use client";

import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { SearchField } from "@/components/ui/search-field";
import type { ProductFilters } from "../catalogue-api";
import { useCategories } from "../catalogue-queries";
import type { StockStatus } from "../catalogue-schemas";
import styles from "./product-filters.module.css";

const SEARCH_DELAY_MS = 300;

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
            <label className={styles.selectBox}>
                <span className="visually-hidden">Category</span>
                <select
                    value={filters.categoryId}
                    onChange={(event) => onChange({ categoryId: event.target.value })}
                    className={styles.select}
                >
                    <option value="">All Categories</option>
                    {categories.data?.items.map((category) => (
                        <option key={category.id} value={category.id}>
                            {category.name}
                        </option>
                    ))}
                </select>
                <ChevronDown size={20} aria-hidden className={styles.selectIcon} />
            </label>
            <label className={styles.selectBox}>
                <span className="visually-hidden">Stock status</span>
                <select
                    value={filters.status}
                    onChange={(event) =>
                        onChange({ status: event.target.value as StockStatus | "" })
                    }
                    className={styles.select}
                >
                    <option value="">All Status</option>
                    <option value="in">In Stock</option>
                    <option value="low">Low Stock</option>
                    <option value="out">Out of Stock</option>
                </select>
                <ChevronDown size={20} aria-hidden className={styles.selectIcon} />
            </label>
        </div>
    );
}
