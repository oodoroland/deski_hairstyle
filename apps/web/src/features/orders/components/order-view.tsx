"use client";

import Link from "next/link";
import { ArrowLeft, Check, X } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { errorMessage } from "@/lib/api-error";
import { formatNaira } from "@/lib/money";
import { useCancelOrder, useCompleteOrder, useOrder } from "../order-queries";
import type { Order } from "../order-schemas";
import { OrderCustomerCard } from "./order-customer-card";
import { OrderItemsCard } from "./order-items-card";
import { OrderPaymentsCard } from "./order-payments-card";
import { OrderReviewLink } from "./order-review-link";
import { OrderActivityCard, OrderStatusCard } from "./order-side-cards";
import { OrderSummaryStrip } from "./order-summary-strip";
import styles from "./order-view.module.css";

const back = (
    <Link href="/dashboard/orders" className={styles.back}>
        <ArrowLeft size={16} aria-hidden /> All orders
    </Link>
);

const header = (
    <PageHeader
        title="Order Details"
        description="View order information, held stock, and complete or cancel the order."
    />
);

/** One order: what was sold to whom, the money, and the one or two actions it still needs. */
export function OrderView({ orderId }: { orderId: string }) {
    const query = useOrder(orderId);
    if (query.isPending) {
        return (
            <div className={styles.page} aria-busy="true">
                {back}
                {header}
                <span className="visually-hidden">Loading order…</span>
                <Skeleton height={96} />
                <Skeleton height={180} />
                <Skeleton height={260} />
            </div>
        );
    }
    if (query.isError) {
        return (
            <div className={styles.page}>
                {back}
                {header}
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
    return <OrderDetails order={query.data.order} />;
}

/** Completing an unpaid order is allowed (pay on delivery, credit), but never by accident. */
function unpaidWarning(order: Order): string {
    const waiting = order.pendingKobo
        ? ` ${formatNaira(order.pendingKobo)} of it is a transfer waiting to be confirmed.`
        : "";
    return `It still has ${formatNaira(order.balanceKobo)} to pay.${waiting} You can record the payment after completing.`;
}

function OrderDetails({ order }: { order: Order }) {
    const complete = useCompleteOrder();
    const cancel = useCancelOrder();
    const failed = complete.error ?? cancel.error;
    const isPending = order.status === "PENDING";
    const isBusy = complete.isPending || cancel.isPending;
    const confirm = useConfirm();

    async function handleCancel() {
        const confirmed = await confirm({
            title: `Cancel order ${order.number}?`,
            message: "Its items go back on sale. A cancelled order cannot be reopened.",
            confirmLabel: "Cancel order",
            cancelLabel: "Keep order",
            tone: "danger",
        });
        if (confirmed) cancel.mutate(order.id);
    }

    async function handleComplete() {
        const confirmed =
            order.balanceKobo === 0 ||
            (await confirm({
                title: `Complete order ${order.number}?`,
                message: unpaidWarning(order),
                confirmLabel: "Complete anyway",
                tone: "warning",
            }));
        if (confirmed) complete.mutate(order.id);
    }

    const actions = isPending && (
        <>
            <Button
                variant="secondary"
                icon={X}
                isLoading={cancel.isPending}
                disabled={isBusy}
                className={styles.cancelButton}
                onClick={handleCancel}
            >
                Cancel Order
            </Button>
            <Button
                icon={Check}
                isLoading={complete.isPending}
                disabled={isBusy}
                className={styles.completeButton}
                onClick={handleComplete}
            >
                Complete Order
            </Button>
        </>
    );

    return (
        <div className={styles.page}>
            {back}
            {header}
            {failed && <Alert>{errorMessage(failed)}</Alert>}
            <div className={styles.layout}>
                <div className={styles.main}>
                    <div className={styles.slotStrip}>
                        <OrderSummaryStrip order={order} />
                    </div>
                    <div className={styles.slotCustomer}>
                        <OrderCustomerCard order={order} />
                    </div>
                    <div className={styles.slotItems}>
                        <OrderItemsCard order={order} />
                    </div>
                    {actions && <div className={styles.actions}>{actions}</div>}
                </div>
                <aside className={styles.aside}>
                    <div className={styles.slotStatus}>
                        <OrderStatusCard order={order} />
                    </div>
                    <div className={styles.slotPayments}>
                        <OrderPaymentsCard order={order} />
                    </div>
                    {order.status !== "CANCELLED" && (
                        <div className={styles.slotReview}>
                            <OrderReviewLink order={order} />
                        </div>
                    )}
                    <div className={styles.slotActivity}>
                        <OrderActivityCard order={order} />
                    </div>
                </aside>
            </div>
            {actions && <div className={styles.mobileBar}>{actions}</div>}
        </div>
    );
}
