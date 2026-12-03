import Link from "next/link";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { OverviewDashboard } from "@/features/overview/components/overview";
import styles from "@/features/orders/components/order-list.module.css";

export default function DashboardPage() {
    return (
        <section>
            <PageHeader
                title="Overview"
                description="How the shop is doing today, and what needs doing next."
                actions={
                    <Link href="/dashboard/orders/new" className={styles.newOrder}>
                        <Plus size={18} aria-hidden /> New order
                    </Link>
                }
            />
            <OverviewDashboard />
        </section>
    );
}
