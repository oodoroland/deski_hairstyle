import { CalendarDays, ShoppingBag } from "lucide-react";
import { formatDateTime } from "@/lib/format-date";
import { SOURCE_ICONS } from "../order-display";
import { SOURCE_LABELS, type Order } from "../order-schemas";
import { StatusBadge } from "./status-badge";
import styles from "./order-view.module.css";

/** The four facts people look for first: number, status, where it came from, when. */
export function OrderSummaryStrip({ order }: { order: Order }) {
    const SourceIcon = SOURCE_ICONS[order.source];
    return (
        <section className={styles.strip} aria-label="Order summary">
            <span className={styles.stripIcon} aria-hidden>
                <ShoppingBag size={26} strokeWidth={1.75} />
            </span>
            <dl className={styles.stripFacts}>
                <div>
                    <dt>Order Number</dt>
                    <dd className={styles.orderNumber}>{order.number}</dd>
                </div>
                <div>
                    <dt>Status</dt>
                    <dd>
                        <StatusBadge status={order.status} />
                    </dd>
                </div>
                <div>
                    <dt>Source</dt>
                    <dd className={styles.withIcon}>
                        <SourceIcon size={18} className={styles.sourceIcon} />
                        {SOURCE_LABELS[order.source]}
                    </dd>
                </div>
                <div>
                    <dt>Order Date</dt>
                    <dd className={styles.withIcon}>
                        <CalendarDays size={18} aria-hidden />
                        {formatDateTime(order.createdAt)}
                    </dd>
                </div>
            </dl>
        </section>
    );
}
