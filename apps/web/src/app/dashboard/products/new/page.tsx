import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { ProductCreateForm } from "@/features/catalogue/components/product-create-form";
import styles from "../products.module.css";

export const metadata: Metadata = { title: "Add product" };

export default function NewProductPage() {
    return (
        <section>
            <Link href="/dashboard/products" className={styles.backLink}>
                <ArrowLeft size={18} aria-hidden /> Back to Products
            </Link>
            <PageHeader
                title="Add New Product"
                description="Create a new product to showcase in your store."
            />
            {/* The current step lives in the URL (useSearchParams needs a Suspense boundary). */}
            <Suspense>
                <ProductCreateForm />
            </Suspense>
        </section>
    );
}
