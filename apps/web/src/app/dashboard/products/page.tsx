import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { ProductList } from "@/features/catalogue/components/product-list";
import styles from "./products.module.css";

export const metadata: Metadata = { title: "Products" };

export default function ProductsPage() {
    return (
        <section>
            <PageHeader
                title="Products"
                description="Manage your wigs, hair care, and accessories."
                actions={
                    <Link href="/dashboard/products/new" className={styles.primaryLink}>
                        <Plus size={20} aria-hidden /> Add Product
                    </Link>
                }
            />
            {/* useSearchParams (filters in the URL) needs a Suspense boundary. */}
            <Suspense fallback={<p aria-busy="true">Loading products…</p>}>
                <ProductList />
            </Suspense>
        </section>
    );
}
