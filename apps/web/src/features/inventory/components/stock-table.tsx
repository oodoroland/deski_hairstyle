"use client";

import { useEffect, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { SearchField } from "@/components/ui/search-field";
import { SkeletonRows } from "@/components/ui/skeleton";
import { errorMessage } from "@/lib/api-error";
import type { StockFilters } from "../inventory-api";
import { useStock } from "../inventory-queries";
import { StockRow } from "./stock-row";
import table from "@/components/ui/table.module.css";
import styles from "./inventory.module.css";

const SEARCH_DELAY_MS = 300;

export function StockTable() {
    const [filters, setFilters] = useState<StockFilters>({ page: 1, q: "", lowOnly: false });
    const [search, setSearch] = useState("");
    const stock = useStock(filters);
    const data = stock.data;
    const refreshing = stock.isPlaceholderData;

    // Applied as you type, after a short pause, like the products search.
    useEffect(() => {
        const query = search.trim();
        const timer = setTimeout(
            () =>
                setFilters((current) =>
                    current.q === query ? current : { ...current, page: 1, q: query },
                ),
            SEARCH_DELAY_MS,
        );
        return () => clearTimeout(timer);
    }, [search]);

    const pageCount = data !== undefined ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;

    return (
        <div className={styles.stack}>
            <div className={styles.toolbar}>
                <div className={styles.search} role="search">
                    <SearchField
                        label="Search products or SKU"
                        value={search}
                        onChange={setSearch}
                        placeholder="Search products or SKU (e.g. lace front, BS-0042)"
                    />
                </div>
                <Checkbox
                    label={
                        data !== undefined
                            ? `Low stock only (${data.lowStockThreshold} or fewer)`
                            : "Low stock only"
                    }
                    checked={filters.lowOnly}
                    onChange={(event) =>
                        setFilters((current) => ({
                            ...current,
                            page: 1,
                            lowOnly: event.target.checked,
                        }))
                    }
                />
            </div>

            {stock.isError ? (
                <Alert
                    action={
                        <Button variant="secondary" onClick={() => stock.refetch()}>
                            Retry
                        </Button>
                    }
                >
                    {errorMessage(stock.error)}
                </Alert>
            ) : (
                <div className={table.wrap}>
                    <table
                        className={`${table.table} ${styles.stockTable} ${refreshing ? table.refreshing : ""}`}
                        aria-busy={stock.isPending || refreshing}
                    >
                        <thead>
                            <tr>
                                <th scope="col">Product</th>
                                <th scope="col" className={styles.skuCell}>
                                    SKU
                                </th>
                                <th scope="col">On hand</th>
                                <th scope="col">
                                    <span className="visually-hidden">Actions</span>
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {data === undefined ? (
                                <SkeletonRows columns={4} label="Loading stock" />
                            ) : data.items.length === 0 ? (
                                <tr>
                                    <td colSpan={4} className={table.empty}>
                                        {filters.q || filters.lowOnly
                                            ? "Nothing matches these filters."
                                            : "No products yet."}
                                    </td>
                                </tr>
                            ) : (
                                data.items.map((item) => (
                                    <StockRow key={item.variantId} item={item} />
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            {pageCount > 1 && (
                <nav className={table.pager} aria-label="Pagination">
                    <Button
                        variant="secondary"
                        disabled={filters.page <= 1}
                        onClick={() =>
                            setFilters((current) => ({ ...current, page: current.page - 1 }))
                        }
                    >
                        Previous
                    </Button>
                    <span className={styles.muted}>
                        Page {filters.page} of {pageCount}
                    </span>
                    <Button
                        variant="secondary"
                        disabled={filters.page >= pageCount}
                        onClick={() =>
                            setFilters((current) => ({ ...current, page: current.page + 1 }))
                        }
                    >
                        Next
                    </Button>
                </nav>
            )}
        </div>
    );
}
