import Link from "next/link";
import { ImageIcon, Lock, Package } from "lucide-react";
import { formatNaira } from "@/lib/money";
import { itemCount, labelValues } from "../order-display";
import type { Order, OrderStatus } from "../order-schemas";
import styles from "./order-items.module.css";

const STOCK_STATE: Record<OrderStatus, string> = {
    PENDING: "Held",
    COMPLETED: "Sold",
    CANCELLED: "Released",
};

/** What was ordered, what is happening to its stock, and the money. */
export function OrderItemsCard({ order }: { order: Order }) {
    const units = order.items.reduce((sum, item) => sum + item.quantity, 0);
    return (
        <section className={styles.card} aria-labelledby="order-items-title">
            <h2 id="order-items-title" className={styles.cardHeader}>
                <Package size={20} aria-hidden /> Order Items ({order.items.length})
            </h2>
            <div className={styles.tableWrap}>
                <table className={styles.table}>
                    {/* Four columns: the product keeps the room; its details sit under the name. */}
                    <colgroup>
                        <col />
                        <col className={styles.colQty} />
                        <col className={styles.colPrice} />
                        <col className={styles.colTotal} />
                    </colgroup>
                    <thead>
                        <tr>
                            <th scope="col">Product</th>
                            <th scope="col">Qty</th>
                            <th scope="col">Unit Price (₦)</th>
                            <th scope="col">Total (₦)</th>
                        </tr>
                    </thead>
                    <tbody>
                        {order.items.map((item) => (
                            <tr key={item.id}>
                                <td>
                                    <div className={styles.product}>
                                        <span className={styles.thumb} aria-hidden>
                                            <ImageIcon size={20} strokeWidth={1.5} />
                                        </span>
                                        <div className={styles.productText}>
                                            <Link
                                                href={`/dashboard/products/${item.productId}`}
                                                className={styles.link}
                                            >
                                                {item.productName}
                                            </Link>
                                            <span className={styles.variant}>
                                                {labelValues(item.variantLabel).map((value, id) => (
                                                    <span key={id} className={styles.variantValue}>
                                                        {value}
                                                    </span>
                                                ))}
                                            </span>
                                            <span className={styles.meta}>
                                                <span className={styles.sku}>SKU: {item.sku}</span>
                                                <span
                                                    className={styles.stockPill}
                                                    data-status={order.status}
                                                >
                                                    {order.status === "PENDING" && (
                                                        <Lock size={12} aria-hidden />
                                                    )}
                                                    {STOCK_STATE[order.status]} ({item.quantity})
                                                </span>
                                            </span>
                                        </div>
                                    </div>
                                </td>
                                <td data-label="Qty">{item.quantity}</td>
                                <td data-label="Unit price">{formatNaira(item.unitPriceKobo)}</td>
                                <td data-label="Total" className={styles.lineTotal}>
                                    {formatNaira(item.lineTotalKobo)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <div className={styles.footer}>
                {order.status === "PENDING" ? (
                    <div className={styles.held} role="note">
                        <Lock size={20} aria-hidden className={styles.heldIcon} />
                        <div>
                            <p className={styles.heldTitle}>
                                Stock is currently held for this order
                            </p>
                            <p>
                                {itemCount(units)} {units === 1 ? "has" : "have"} been reserved.
                                Complete the order to deduct the stock, or cancel to release the
                                hold.
                            </p>
                        </div>
                    </div>
                ) : (
                    <span />
                )}
                <dl className={styles.totals}>
                    <div>
                        <dt>Subtotal</dt>
                        <dd>{formatNaira(order.subtotalKobo)}</dd>
                    </div>
                    <div>
                        <dt>Discount</dt>
                        <dd className={order.discountKobo > 0 ? styles.discount : undefined}>
                            {order.discountKobo > 0
                                ? `- ${formatNaira(order.discountKobo)}`
                                : formatNaira(0)}
                        </dd>
                    </div>
                    <div>
                        <dt>Delivery Fee</dt>
                        <dd>{formatNaira(order.deliveryFeeKobo)}</dd>
                    </div>
                    <div className={styles.total}>
                        <dt>Total</dt>
                        <dd>{formatNaira(order.totalKobo)}</dd>
                    </div>
                </dl>
            </div>
        </section>
    );
}
