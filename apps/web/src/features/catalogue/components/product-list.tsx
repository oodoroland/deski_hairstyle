"use client";

import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import table from "@/components/ui/table.module.css";
import { errorMessage } from "@/lib/api-error";
import { SkeletonRows } from "@/components/ui/skeleton";
import { PRODUCTS_PER_PAGE, type ProductFilters } from "../catalogue-api";
import { useDeleteProduct, useProductList, useProductSummary } from "../catalogue-queries";
import type { ProductListItem } from "../catalogue-schemas";
import { useProductFilters } from "../hooks/use-product-filters";
import { ProductFiltersBar } from "./product-filters";
import { ProductRow } from "./product-row";
import { ProductSummary } from "./product-summary";
import styles from "./product-list.module.css";

type SortKey = ProductFilters["sort"];

export function ProductList() {
    const { filters, setFilters } = useProductFilters();
    const list = useProductList(filters);
    const summary = useProductSummary();
    const deleteProduct = useDeleteProduct();
    const [error, setError] = useState("");
    const deletingId = deleteProduct.isPending ? (deleteProduct.variables?.[0] ?? null) : null;

    async function handleDelete(product: ProductListItem) {
        if (!window.confirm(`Delete "${product.name}" and all its variants?`)) return;
        setError("");
        try {
            await deleteProduct.mutateAsync([product.id]);
        } catch (caught) {
            setError(errorMessage(caught));
        }
    }

    function sortHeader(key: SortKey, label: string) {
        const active = filters.sort === key;
        const Icon = !active ? ArrowUpDown : filters.dir === "asc" ? ArrowUp : ArrowDown;
        // Clicking the active column flips it; a new column starts A→Z or newest first.
        const toggled = filters.dir === "asc" ? "desc" : "asc";
        const nextDir = active ? toggled : key === "name" ? "asc" : "desc";
        return (
            <th
                scope="col"
                aria-sort={
                    active ? (filters.dir === "asc" ? "ascending" : "descending") : undefined
                }
            >
                <button
                    type="button"
                    className={styles.sortButton}
                    onClick={() => setFilters({ sort: key, dir: nextDir })}
                >
                    {label}
                    <Icon size={16} aria-hidden className={active ? undefined : styles.sortIdle} />
                </button>
            </th>
        );
    }

    const data = list.data;
    const total = data?.total ?? 0;
    const pageCount = Math.max(1, Math.ceil(total / PRODUCTS_PER_PAGE));
    const first = (filters.page - 1) * PRODUCTS_PER_PAGE + 1;
    const filtered = Boolean(filters.q || filters.categoryId || filters.status);
    // Previous rows stay visible (dimmed) while new filters or pages load.
    const refreshing = list.isPlaceholderData;
    const pastLastPage = !refreshing && data !== undefined && data.items.length === 0 && total > 0;

    // e.g. the last product on the last page was deleted: step back to a page that exists.
    useEffect(() => {
        if (pastLastPage) setFilters({ page: pageCount });
    }, [pastLastPage, pageCount, setFilters]);

    return (
        <div className={styles.stack}>
            <ProductSummary summary={summary.data} />
            <ProductFiltersBar filters={filters} onChange={setFilters} />
            {error && <Alert>{error}</Alert>}

            {list.isError ? (
                <Alert
                    action={
                        <Button variant="secondary" onClick={() => list.refetch()}>
                            Retry
                        </Button>
                    }
                >
                    {errorMessage(list.error)}
                </Alert>
            ) : (
                <div className={table.wrap}>
                    <table
                        className={`${table.table} ${styles.table} ${refreshing ? table.refreshing : ""}`}
                        aria-busy={list.isPending || refreshing}
                    >
                        <thead>
                            <tr>
                                {sortHeader("name", "Product")}
                                <th scope="col">Category</th>
                                <th scope="col">Price</th>
                                <th scope="col">Stock</th>
                                <th scope="col">Status</th>
                                {sortHeader("updated", "Updated")}
                                <th scope="col" className={styles.actionsHeader}>
                                    Actions
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {data === undefined ? (
                                <SkeletonRows columns={7} label="Loading products" rowHeight={77} />
                            ) : data.items.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className={table.empty}>
                                        {filtered
                                            ? "No products match these filters."
                                            : "No products yet. Add your first product to get started."}
                                    </td>
                                </tr>
                            ) : (
                                data.items.map((product) => (
                                    <ProductRow
                                        key={product.id}
                                        product={product}
                                        onDelete={handleDelete}
                                        isDeleting={deletingId === product.id}
                                    />
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            {data !== undefined && total > 0 && (
                <div className={styles.footer}>
                    <p className={styles.meta}>
                        Showing {first}–{first + data.items.length - 1} of {total} products
                    </p>
                    <Pagination
                        page={filters.page}
                        pageCount={pageCount}
                        onChange={(page) => setFilters({ page })}
                    />
                </div>
            )}
        </div>
    );
}
