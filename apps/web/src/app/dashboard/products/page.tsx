import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { ProductTable } from "@/features/catalogue/components/product-table";
import styles from "./products.module.css";

export const metadata: Metadata = { title: "Products" };

export default function ProductsPage() {
    return (
        <section>
            <PageHeader
                title="Products"
                description="Everything you sell, with prices per length or colour."
                actions={
                    <Link href="/dashboard/products/new" className={styles.primaryLink}>
                        <Plus size={18} aria-hidden /> New product
                    </Link>
                }
            />
            <ProductTable />
        </section>
    );
}
