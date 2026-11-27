"use client";

import { useState } from "react";
import Link from "next/link";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { formatNaira } from "@/lib/money";
import { useApiResource } from "@/lib/use-api-resource";
import { listProducts } from "../catalogue-api";
import type { ProductList } from "../catalogue-schemas";
import styles from "./catalogue.module.css";

function priceRange({ minPriceKobo, maxPriceKobo }: ProductList["items"][number]) {
    if (minPriceKobo === null || maxPriceKobo === null) return "No active variants";
    if (minPriceKobo === maxPriceKobo) return formatNaira(minPriceKobo);
    return `${formatNaira(minPriceKobo)} – ${formatNaira(maxPriceKobo)}`;
}

export function ProductTable() {
    const [page, setPage] = useState(1);
    const { state, reload } = useApiResource(`products:${page}`, (signal) =>
        listProducts(page, signal),
    );

    if (state.status === "loading") return <p aria-busy="true">Loading products…</p>;
    if (state.status === "error") {
        return (
            <Alert
                action={
                    <Button variant="secondary" onClick={reload}>
                        Retry
                    </Button>
                }
            >
                {state.message}
            </Alert>
        );
    }

    const { items, total, limit } = state.data;
    const pageCount = Math.max(1, Math.ceil(total / limit));

    return (
        <>
            <div className={styles.tableWrap}>
                <table className={styles.table}>
                    <thead>
                        <tr>
                            <th scope="col">Product</th>
                            <th scope="col">Category</th>
                            <th scope="col">Price</th>
                            <th scope="col">Variants</th>
                        </tr>
                    </thead>
                    <tbody>
                        {items.length === 0 ? (
                            <tr>
                                <td colSpan={4} className={styles.empty}>
                                    No products yet. Add your first product to get started.
                                </td>
                            </tr>
                        ) : (
                            items.map((product) => (
                                <tr key={product.id}>
                                    <td>
                                        <Link
                                            href={`/dashboard/products/${product.id}`}
                                            className={styles.link}
                                        >
                                            {product.name}
                                        </Link>
                                    </td>
                                    <td className={styles.muted}>
                                        {product.category?.name ?? "—"}
                                    </td>
                                    <td>{priceRange(product)}</td>
                                    <td>{product.variantCount}</td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
            {pageCount > 1 && (
                <nav className={styles.pager} aria-label="Pagination">
                    <Button
                        variant="secondary"
                        disabled={page <= 1}
                        onClick={() => setPage(page - 1)}
                    >
                        Previous
                    </Button>
                    <span className={styles.muted}>
                        Page {page} of {pageCount}
                    </span>
                    <Button
                        variant="secondary"
                        disabled={page >= pageCount}
                        onClick={() => setPage(page + 1)}
                    >
                        Next
                    </Button>
                </nav>
            )}
        </>
    );
}
