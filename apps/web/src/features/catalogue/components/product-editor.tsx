"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { useApiResource } from "@/lib/use-api-resource";
import { getProduct } from "../catalogue-api";
import { ProductDetailsForm } from "./product-details-form";
import { VariantList } from "./variant-list";
import styles from "./catalogue.module.css";

export function ProductEditor({ productId }: { productId: string }) {
    const { state, reload } = useApiResource(`product:${productId}`, (signal) =>
        getProduct(productId, signal),
    );

    const back = (
        <Link href="/dashboard/products" className={styles.link}>
            <ArrowLeft size={16} aria-hidden /> All products
        </Link>
    );

    if (state.status === "loading") return <p aria-busy="true">Loading product…</p>;
    if (state.status === "error") {
        return (
            <div className={styles.stack}>
                {back}
                <Alert
                    action={
                        <Button variant="secondary" onClick={reload}>
                            Retry
                        </Button>
                    }
                >
                    {state.message}
                </Alert>
            </div>
        );
    }

    const { product } = state.data;
    return (
        <div className={styles.stack}>
            {back}
            <PageHeader title={product.name} />
            {/* Keyed by name so the form resets to saved values after each save. */}
            <ProductDetailsForm key={product.name} product={product} onSaved={reload} />
            <VariantList product={product} onChanged={reload} />
        </div>
    );
}
