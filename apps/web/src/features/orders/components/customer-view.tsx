"use client";

import { useState } from "react";
import Link from "next/link";
import {
    ArrowLeft,
    Banknote,
    CalendarDays,
    MapPin,
    Pencil,
    Phone,
    ShoppingBag,
    XCircle,
} from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCard } from "@/components/ui/stat-card";
import { errorMessage } from "@/lib/api-error";
import { formatDate } from "@/lib/format-date";
import { formatNaira } from "@/lib/money";
import { useCustomer } from "../order-queries";
import { formatPhone, whatsAppLink, type Customer } from "../order-schemas";
import { CustomerEditForm } from "./customer-edit-form";
import { CustomerIdentity } from "./customer-identity";
import { OrderList } from "./order-list";
import styles from "./customer-view.module.css";

const back = (
    <Link href="/dashboard/customers" className={styles.back}>
        <ArrowLeft size={16} aria-hidden /> All customers
    </Link>
);

/** One customer: what they have ordered and spent, how to reach them, and their orders. */
export function CustomerView({
    customerId,
    startEditing,
}: {
    customerId: string;
    startEditing: boolean;
}) {
    const query = useCustomer(customerId);
    if (query.isPending) {
        return (
            <div className={styles.page} aria-busy="true">
                {back}
                <span className="visually-hidden">Loading customer…</span>
                <Skeleton width={280} height={56} />
                <Skeleton height={96} />
                <Skeleton height={240} />
            </div>
        );
    }
    if (query.isError) {
        return (
            <div className={styles.page}>
                {back}
                <Alert
                    action={
                        <Button variant="secondary" onClick={() => query.refetch()}>
                            Retry
                        </Button>
                    }
                >
                    {errorMessage(query.error)}
                </Alert>
            </div>
        );
    }
    return <CustomerDetails customer={query.data.customer} startEditing={startEditing} />;
}

function CustomerDetails({
    customer,
    startEditing,
}: {
    customer: Customer;
    startEditing: boolean;
}) {
    const [isEditing, setIsEditing] = useState(startEditing);
    return (
        <div className={styles.page}>
            {back}
            <header className={styles.header}>
                <CustomerIdentity customer={customer} size="lg" />
            </header>

            <div className={styles.stats}>
                <StatCard label="Orders" value={customer.orderCount} icon={ShoppingBag} />
                <StatCard
                    label="Total Spent"
                    value={formatNaira(customer.totalSpentKobo)}
                    icon={Banknote}
                    tone="success"
                />
                <StatCard
                    label="Last Order"
                    value={customer.lastOrderAt ? formatDate(customer.lastOrderAt) : "None yet"}
                    icon={CalendarDays}
                    tone="warning"
                />
                <StatCard
                    label="Cancelled"
                    value={customer.cancelledCount}
                    icon={XCircle}
                    tone="danger"
                />
            </div>

            <div className={styles.layout}>
                <section className={styles.orders} aria-labelledby="customer-orders">
                    <h2 id="customer-orders" className={styles.sectionTitle}>
                        Orders
                    </h2>
                    <OrderList customerId={customer.id} />
                </section>

                <section className={styles.card} aria-labelledby="customer-contact">
                    <div className={styles.cardHeader}>
                        <h2 id="customer-contact">Contact</h2>
                        {!isEditing && (
                            <Button
                                variant="secondary"
                                size="sm"
                                icon={Pencil}
                                onClick={() => setIsEditing(true)}
                            >
                                Edit
                            </Button>
                        )}
                    </div>
                    {isEditing ? (
                        <CustomerEditForm customer={customer} onDone={() => setIsEditing(false)} />
                    ) : (
                        <dl className={styles.contact}>
                            <div>
                                <dt>Phone</dt>
                                <dd className={styles.phone}>
                                    {formatPhone(customer.phone)}
                                    <span className={styles.contactLinks}>
                                        <a
                                            href={whatsAppLink(customer.phone)}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className={styles.contactLink}
                                        >
                                            <WhatsAppIcon size={16} /> WhatsApp
                                        </a>
                                        <a
                                            href={`tel:${customer.phone}`}
                                            className={styles.contactLink}
                                        >
                                            <Phone size={16} aria-hidden /> Call
                                        </a>
                                    </span>
                                </dd>
                            </div>
                            <div>
                                <dt>Email</dt>
                                <dd>
                                    {customer.email ?? <span className={styles.muted}>None</span>}
                                </dd>
                            </div>
                            <div>
                                <dt>
                                    <MapPin size={14} aria-hidden /> Delivery address
                                </dt>
                                <dd>
                                    {customer.address || (
                                        <span className={styles.muted}>None yet</span>
                                    )}
                                </dd>
                            </div>
                            <div>
                                <dt>Customer since</dt>
                                <dd>{formatDate(customer.createdAt)}</dd>
                            </div>
                        </dl>
                    )}
                </section>
            </div>
        </div>
    );
}
