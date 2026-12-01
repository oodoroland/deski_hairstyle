import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { OrderList } from "@/features/orders/components/order-list";
import styles from "@/features/orders/components/order-list.module.css";

export const metadata: Metadata = { title: "Orders" };

export default function OrdersPage() {
    return (
        <section>
            <PageHeader
                title="Orders"
                description="Orders from WhatsApp, Instagram, TikTok, calls and walk-ins."
                actions={
                    <Link href="/dashboard/orders/new" className={styles.newOrder}>
                        <Plus size={18} aria-hidden /> New order
                    </Link>
                }
            />
            <OrderList />
        </section>
    );
}
