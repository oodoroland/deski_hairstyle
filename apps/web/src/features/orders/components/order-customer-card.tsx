import { FileText, MapPin, Phone, Truck, User } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
import { DELIVERY_LABELS, formatPhone, whatsAppLink, type Order } from "../order-schemas";
import styles from "./order-view.module.css";

/** Who ordered and how they get it. The number opens WhatsApp; the phone icon calls. */
export function OrderCustomerCard({ order }: { order: Order }) {
    const isDelivery = order.deliveryMethod === "DELIVERY";
    return (
        <section className={styles.card} aria-labelledby="order-customer-title">
            <h2 id="order-customer-title" className={styles.cardHeader}>
                <User size={20} aria-hidden /> Customer Details
            </h2>
            <div className={styles.customerGrid}>
                <dl className={styles.details}>
                    <div>
                        <dt>Name</dt>
                        <dd className={styles.strong}>{order.customerName}</dd>
                    </div>
                    <div>
                        <dt>Phone</dt>
                        <dd className={styles.withIcon}>
                            <a
                                className={styles.whatsApp}
                                href={whatsAppLink(order.customerPhone)}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`Message ${formatPhone(order.customerPhone)} on WhatsApp`}
                            >
                                <WhatsAppIcon size={18} />
                                {formatPhone(order.customerPhone)}
                            </a>
                            <a
                                className={styles.call}
                                href={`tel:${order.customerPhone}`}
                                aria-label={`Call ${order.customerName}`}
                            >
                                <span
                                    style={{
                                        display: "inline-flex",
                                        alignItems: "center",
                                        gap: "4px",
                                    }}
                                >
                                    <Phone size={16} aria-hidden /> Call
                                </span>
                            </a>
                        </dd>
                    </div>
                    <div>
                        <dt>Email</dt>
                        <dd>{order.customerEmail ?? <span className={styles.muted}>None</span>}</dd>
                    </div>
                </dl>
                <dl className={styles.details}>
                    <div>
                        <dt className={styles.withIcon}>
                            <Truck size={16} aria-hidden /> Delivery Method
                        </dt>
                        <dd>{DELIVERY_LABELS[order.deliveryMethod]}</dd>
                    </div>
                    <div>
                        <dt className={styles.withIcon}>
                            <MapPin size={16} aria-hidden />{" "}
                            {isDelivery ? "Delivery Address" : "Collection"}
                        </dt>
                        <dd>{isDelivery ? order.deliveryAddress : "From the shop"}</dd>
                    </div>
                    <div>
                        <dt className={styles.withIcon}>
                            <FileText size={16} aria-hidden /> Notes
                        </dt>
                        <dd>{order.note || <span className={styles.muted}>None</span>}</dd>
                    </div>
                </dl>
            </div>
        </section>
    );
}
