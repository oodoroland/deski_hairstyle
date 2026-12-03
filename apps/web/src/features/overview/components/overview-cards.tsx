import Link from "next/link";
import { Clock, PackageX, ShoppingBag } from "lucide-react";
import { variantLabel } from "@/features/catalogue/catalogue-schemas";
import {
    PaymentBadge,
    StatusBadge,
    showsPaymentBadge,
} from "@/features/orders/components/status-badge";
import { formatDateTime } from "@/lib/format-date";
import { formatNaira } from "@/lib/money";
import type { Overview } from "../overview-api";
import styles from "./overview.module.css";

/** The latest orders, each one tap from its page, with a nudge for the ones still pending. */
export function RecentOrdersCard({ overview }: { overview: Overview }) {
    const { recentOrders, pendingOrders } = overview;
    return (
        <section className={styles.card} aria-labelledby="recent-orders-title">
            <h2 id="recent-orders-title" className={styles.cardHeader}>
                <ShoppingBag size={20} aria-hidden /> Recent orders
                <Link href="/dashboard/orders" className={styles.headerLink}>
                    View all
                </Link>
            </h2>
            {pendingOrders > 0 && (
                <p className={styles.notice}>
                    <Clock size={18} aria-hidden />
                    {pendingOrders} {pendingOrders === 1 ? "order is" : "orders are"} waiting to be
                    completed or cancelled.
                </p>
            )}
            {recentOrders.length === 0 ? (
                <p className={styles.empty}>
                    No orders yet. <Link href="/dashboard/orders/new">Record the first one</Link>.
                </p>
            ) : (
                <ul className={styles.list}>
                    {recentOrders.map((order) => (
                        <li key={order.id}>
                            <Link
                                href={`/dashboard/orders/${order.id}`}
                                className={styles.orderRow}
                            >
                                <span className={styles.rowMain}>
                                    <span className={styles.strong}>
                                        {order.number}{" "}
                                        <span className={styles.customer}>
                                            {order.customerName}
                                        </span>
                                    </span>
                                    <span className={styles.muted}>
                                        {formatDateTime(order.createdAt)}
                                    </span>
                                </span>
                                <span className={styles.rowSide}>
                                    <span className={styles.amount}>
                                        {formatNaira(order.totalKobo)}
                                    </span>
                                    <span className={styles.badges}>
                                        <StatusBadge status={order.status} />
                                        {showsPaymentBadge(order) && (
                                            <PaymentBadge status={order.paymentStatus} />
                                        )}
                                    </span>
                                </span>
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}

/** Items running out, so the owner can restock before a customer is turned away. */
export function LowStockCard({ lowStock }: { lowStock: Overview["lowStock"] }) {
    const more = lowStock.total - lowStock.items.length;
    return (
        <section className={styles.card} aria-labelledby="low-stock-title">
            <h2 id="low-stock-title" className={styles.cardHeader}>
                <PackageX size={20} aria-hidden /> Low stock
                <Link href="/dashboard/stock" className={styles.headerLink}>
                    Open stock
                </Link>
            </h2>
            {lowStock.items.length === 0 ? (
                <p className={styles.empty}>
                    Nothing is running low. Items with {lowStock.threshold} or fewer show here.
                </p>
            ) : (
                <ul className={styles.list}>
                    {lowStock.items.map((item) => (
                        <li key={item.variantId} className={styles.stockRow}>
                            <span className={styles.rowMain}>
                                <Link
                                    href={`/dashboard/products/${item.productId}`}
                                    className={styles.strong}
                                >
                                    {item.productName}
                                </Link>
                                <span className={styles.muted}>{variantLabel(item.options)}</span>
                            </span>
                            <span
                                className={styles.left}
                                data-empty={item.onHand === 0 || undefined}
                            >
                                {item.onHand === 0 ? "Out of stock" : `${item.onHand} left`}
                            </span>
                        </li>
                    ))}
                </ul>
            )}
            {more > 0 && (
                <p className={styles.more}>
                    And {more} more. <Link href="/dashboard/stock">See all low stock</Link>
                </p>
            )}
        </section>
    );
}
