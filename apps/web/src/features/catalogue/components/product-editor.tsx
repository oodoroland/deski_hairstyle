"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Share2 } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { errorMessage } from "@/lib/api-error";
import { useProduct } from "../catalogue-queries";
import { ShareDialog } from "../media/share-dialog";
import { ProductDetailsForm } from "./product-details-form";
import styles from "./catalogue.module.css";

function EditorSkeleton() {
    return (
        <div className={styles.stack} aria-busy="true">
            <span className="visually-hidden">Loading product…</span>
            <Skeleton width={280} height={36} />
            <div className={`${styles.card} ${styles.stack}`} aria-hidden>
                <Skeleton width={120} height={24} />
                {[1, 2, 3].map((field) => (
                    <div key={field} className={styles.stack}>
                        <Skeleton width={90} />
                        <Skeleton height={44} />
                    </div>
                ))}
            </div>
            <Skeleton height={160} />
        </div>
    );
}

export function ProductEditor({ productId }: { productId: string }) {
    const query = useProduct(productId);
    const [isSharing, setIsSharing] = useState(false);

    const back = (
        <Link href="/dashboard/products" className={styles.link}>
            <ArrowLeft size={16} aria-hidden /> All products
        </Link>
    );

    if (query.isPending) {
        return (
            <div className={styles.stack}>
                {back}
                <EditorSkeleton />
            </div>
        );
    }
    if (query.isError) {
        return (
            <div className={styles.stack}>
                {back}
                <Alert
                    action={
                        <Button variant="secondary" onClick={() => query.refetch()}>
                            Retry
                        </Button>
                    }
                >
                    {errorMessage(query.error)}
                </Alert>
            </div>
        );
    }

    const { product } = query.data;
    return (
        <div className={styles.stack}>
            {back}
            <PageHeader
                title={product.name}
                actions={
                    <Button variant="secondary" icon={Share2} onClick={() => setIsSharing(true)}>
                        Share
                    </Button>
                }
            />
            <ProductDetailsForm key={product.id} product={product} />
            {isSharing && (
                <ShareDialog
                    productId={product.id}
                    productName={product.name}
                    onClose={() => setIsSharing(false)}
                />
            )}
        </div>
    );
}
