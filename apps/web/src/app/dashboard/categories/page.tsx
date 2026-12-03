import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { CategoryManager } from "@/features/catalogue/components/category-manager";

export const metadata: Metadata = { title: "Categories" };

export default function CategoriesPage() {
    return (
        <section>
            <PageHeader
                title="Categories"
                description="Group your products so they are easy to find, here and on the website."
            />
            <CategoryManager />
        </section>
    );
}
