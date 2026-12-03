import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { OrderForm } from "@/features/orders/components/order-form";
import styles from "@/features/orders/components/order-view.module.css";

export const metadata: Metadata = { title: "New order" };

export default function NewOrderPage() {
    return (
        <section className={styles.stack}>
            <Link href="/dashboard/orders" className={styles.back}>
                <ArrowLeft size={16} aria-hidden /> All orders
            </Link>
            <PageHeader
                title="New order"
                description="Record an order taken by message, call or in the shop. Its items are held until you complete or cancel it."
            />
            <OrderForm />
        </section>
    );
}
