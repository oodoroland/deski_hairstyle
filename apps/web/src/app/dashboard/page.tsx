import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";

/** Placeholder until Phase 4 adds recent orders, balances and low stock. */
export default function DashboardPage() {
    return (
        <section>
            <PageHeader title="Overview" description="Welcome to your store dashboard." />
            <p>
                Start by adding your <Link href="/dashboard/products">products</Link>.
            </p>
        </section>
    );
}
