"use client";

import { Ban, Layers, Package, TriangleAlert } from "lucide-react";
import type { z } from "zod";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCard } from "@/components/ui/stat-card";
import type { productSummaryResponseSchema } from "../catalogue-schemas";
import styles from "./product-list.module.css";

type Summary = z.infer<typeof productSummaryResponseSchema>;

/** Counts across all products, independent of the list filters. Skeleton values until loaded. */
export function ProductSummary({ summary }: { summary: Summary | undefined }) {
    const value = (pick: (s: Summary) => number) =>
        summary ? pick(summary) : <Skeleton width={48} height={28} />;

    return (
        <section className={styles.summary} aria-label="Product summary" aria-busy={!summary}>
            <StatCard label="Total Products" value={value((s) => s.total)} icon={Package} />
            <StatCard
                label="In Stock"
                value={value((s) => s.inStock)}
                icon={Layers}
                tone="success"
            />
            <StatCard
                label="Low Stock"
                value={value((s) => s.lowStock)}
                icon={TriangleAlert}
                tone="warning"
            />
            <StatCard
                label="Out of Stock"
                value={value((s) => s.outOfStock)}
                icon={Ban}
                tone="danger"
            />
        </section>
    );
}
