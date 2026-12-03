import { CircleCheck, CircleDot, CircleX, History, Layers, Lock } from "lucide-react";
import { formatDateTime } from "@/lib/format-date";
import { formatNaira } from "@/lib/money";
import { itemCount } from "../order-display";
import { SOURCE_LABELS, type Order } from "../order-schemas";
import { PAYMENT_METHOD_LABELS } from "../payment-schemas";
import styles from "./order-view.module.css";

const STATUS_TEXT = {
    PENDING: { icon: CircleDot, title: "Pending", text: "Waiting to be completed." },
    COMPLETED: { icon: CircleCheck, title: "Completed", text: "The customer has the items." },
    CANCELLED: { icon: CircleX, title: "Cancelled", text: "This order will not go ahead." },
} as const;

const unitsOf = (order: Order) => order.items.reduce((sum, item) => sum + item.quantity, 0);

/** Where the order stands and what each action will do to the stock. */
export function OrderStatusCard({ order }: { order: Order }) {
    const units = unitsOf(order);
    const status = STATUS_TEXT[order.status];
    const stock = {
        PENDING: `${itemCount(units)} reserved`,
        COMPLETED: `${itemCount(units)} taken off the shelf`,
        CANCELLED: `${itemCount(units)} released back to stock`,
    }[order.status];

    return (
        <section className={styles.card} aria-labelledby="order-status-title">
            <h2 id="order-status-title" className={styles.cardHeader}>
                <Layers size={20} aria-hidden /> Order Status & Stock
            </h2>
            <div className={styles.sideBody}>
                <div className={styles.statusBox} data-status={order.status}>
                    <status.icon size={20} aria-hidden />
                    <div>
                        <p className={styles.statusTitle}>{status.title}</p>
                        <p className={styles.statusText}>{status.text}</p>
                    </div>
                </div>
                <div className={styles.sideRow}>
                    <Lock size={20} aria-hidden />
                    <div>
                        <p className={styles.strong}>
                            {order.status === "PENDING" ? "Held Stock" : "Stock"}
                        </p>
                        <p className={styles.muted}>{stock}</p>
                    </div>
                </div>
                {order.status === "PENDING" && (
                    <div className={styles.sideRow}>
                        <Layers size={20} aria-hidden />
                        <div>
                            <p className={styles.strong}>What happens next?</p>
                            <ul className={styles.next}>
                                <li data-tone="success">
                                    <strong>Complete Order:</strong> deducts {itemCount(units)} from
                                    stock and marks the order as Completed.
                                </li>
                                <li data-tone="danger">
                                    <strong>Cancel Order:</strong> releases the {itemCount(units)}{" "}
                                    back to stock and marks the order as Cancelled.
                                </li>
                            </ul>
                        </div>
                    </div>
                )}
            </div>
        </section>
    );
}

type Event = { title: string; at: string | null; text: string; tone: "done" | "waiting" };

/** The order's story so far, oldest first. */
export function OrderActivityCard({ order }: { order: Order }) {
    const units = unitsOf(order);
    const events: Event[] = [
        {
            title: "Order created",
            at: order.createdAt,
            text: `Order received via ${SOURCE_LABELS[order.source]}.`,
            tone: "done",
        },
        {
            title: "Stock held",
            at: order.createdAt,
            text: `${itemCount(units)} reserved from inventory.`,
            tone: "done",
        },
    ];
    // Payments and the order's own events, oldest first; "Awaiting action" stays last.
    for (const payment of order.payments) {
        const what = `${formatNaira(payment.amountKobo)} by ${PAYMENT_METHOD_LABELS[payment.method].toLowerCase()}`;
        events.push(
            payment.status === "PENDING"
                ? {
                      title: "Transfer recorded",
                      at: payment.createdAt,
                      text: `${what}, waiting to be confirmed.`,
                      tone: "waiting",
                  }
                : {
                      title: "Payment received",
                      at: payment.confirmedAt,
                      text: `${what}.`,
                      tone: "done",
                  },
        );
        if (payment.voidedAt) {
            events.push({
                title: "Payment removed",
                at: payment.voidedAt,
                text: `${what} no longer counts.`,
                tone: "done",
            });
        }
    }
    if (order.status === "COMPLETED") {
        events.push({
            title: "Order completed",
            at: order.completedAt,
            text: `${itemCount(units)} taken off the shelf.`,
            tone: "done",
        });
    } else if (order.status === "CANCELLED") {
        events.push({
            title: "Order cancelled",
            at: order.cancelledAt,
            text: `${itemCount(units)} released back to stock.`,
            tone: "done",
        });
    }
    events.sort((a, b) => (a.at ?? "").localeCompare(b.at ?? ""));
    if (order.status === "PENDING") {
        events.push({
            title: "Awaiting action",
            at: null,
            text: "Complete the order to deduct stock or cancel to release the hold.",
            tone: "waiting",
        });
    }

    return (
        <section className={styles.card} aria-labelledby="order-activity-title">
            <h2 id="order-activity-title" className={styles.cardHeader}>
                <History size={20} aria-hidden /> Activity & Stock History
            </h2>
            <ol className={styles.timeline}>
                {events.map((event, index) => (
                    <li key={index} className={styles.event} data-tone={event.tone}>
                        <p className={styles.strong}>{event.title}</p>
                        {event.at && <p className={styles.muted}>{formatDateTime(event.at)}</p>}
                        <p className={styles.eventText}>{event.text}</p>
                    </li>
                ))}
            </ol>
        </section>
    );
}
