import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { StockTable } from "@/features/inventory/components/stock-table";

export const metadata: Metadata = { title: "Stock" };

export default function StockPage() {
    return (
        <section>
            <PageHeader
                title="Stock"
                description="What is on the shelf, and every change with its reason."
            />
            <StockTable />
        </section>
    );
}
