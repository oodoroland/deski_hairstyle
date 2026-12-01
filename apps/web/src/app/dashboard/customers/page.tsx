import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { CustomerList } from "@/features/orders/components/customer-list";

export const metadata: Metadata = { title: "Customers" };

export default function CustomersPage() {
    return (
        <section>
            <PageHeader
                title="Customers"
                description="Everyone who has ordered. Added automatically when you record an order."
            />
            <CustomerList />
        </section>
    );
}
