import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { ProductCreateForm } from "@/features/catalogue/components/product-create-form";

export const metadata: Metadata = { title: "New product" };

export default function NewProductPage() {
    return (
        <section>
            <PageHeader title="New product" />
            <ProductCreateForm />
        </section>
    );
}
