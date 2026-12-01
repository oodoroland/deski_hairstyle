"use client";

import { useState, type FormEvent } from "react";
import { Search } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { TextField } from "@/components/ui/text-field";
import { SkeletonRows } from "@/components/ui/skeleton";
import { errorMessage } from "@/lib/api-error";
import type { StockFilters } from "../inventory-api";
import { useStock } from "../inventory-queries";
import { StockRow } from "./stock-row";
import table from "@/components/ui/table.module.css";
import styles from "./inventory.module.css";

export function StockTable() {
    const [filters, setFilters] = useState<StockFilters>({ page: 1, q: "", lowOnly: false });
    const [search, setSearch] = useState("");
    const stock = useStock(filters);
    const data = stock.data;
    const refreshing = stock.isPlaceholderData;

    function handleSearch(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setFilters((current) => ({ ...current, page: 1, q: search.trim() }));
    }

    const pageCount = data !== undefined ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;

    return (
        <div className={styles.stack}>
            <div className={styles.toolbar}>
                <form className={styles.search} onSubmit={handleSearch} role="search">
                    <TextField
                        label="Search products or SKU"
                        icon={Search}
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        maxLength={120}
                    />
                    <Button type="submit" variant="secondary">
                        Search
                    </Button>
                </form>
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
