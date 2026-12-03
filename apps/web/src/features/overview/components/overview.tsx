"use client";

import Link from "next/link";
import { CalendarRange, HandCoins, Landmark, TrendingUp } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCard } from "@/components/ui/stat-card";
import { errorMessage } from "@/lib/api-error";
import { formatNaira } from "@/lib/money";
import { useOverview } from "../overview-api";
import { LowStockCard, RecentOrdersCard } from "./overview-cards";
import styles from "./overview.module.css";

/** Summary figures in whole naira: kobo add nothing at a glance and make big amounts too long. */
const naira = (kobo: number) => formatNaira(Math.round(kobo / 100) * 100);

const orders = (n: number) => `${n} ${n === 1 ? "order" : "orders"}`;

function StatValue({ amount, detail }: { amount: string; detail: string }) {
    return (
        <>
            {amount}
            <span className={styles.statDetail}>{detail}</span>
        </>
    );
}

/** The owner's first screen: today's money, what is owed, and what needs doing next. */
export function OverviewDashboard() {
    const query = useOverview();
    if (query.isPending) {
        return (
            <div className={styles.page} aria-busy="true">
                <span className="visually-hidden">Loading overview…</span>
                <div className={styles.stats}>
                    {[0, 1, 2, 3].map((n) => (
                        <Skeleton key={n} height={104} />
                    ))}
                </div>
                <Skeleton height={320} />
            </div>
        );
    }
    if (query.isError) {
        return (
            <Alert
                action={
                    <Button variant="secondary" onClick={() => query.refetch()}>
                        Retry
                    </Button>
                }
            >
                {errorMessage(query.error)}
            </Alert>
        );
    }

    const { today, month, owed, pendingTransfers } = query.data;
    return (
        <div className={styles.page}>
            <div className={styles.stats}>
                <StatCard
                    label="Sales today"
                    fitChars={naira(today.salesKobo).length}
                    icon={TrendingUp}
                    value={
                        <StatValue
                            amount={naira(today.salesKobo)}
                            detail={orders(today.orderCount)}
                        />
                    }
                />
                <StatCard
                    label="This month"
                    fitChars={naira(month.salesKobo).length}
                    icon={CalendarRange}
                    tone="success"
                    value={
                        <StatValue
                            amount={naira(month.salesKobo)}
                            detail={orders(month.orderCount)}
                        />
                    }
                />
                <StatCard
                    label="Still to be paid"
                    fitChars={naira(owed.amountKobo).length}
                    icon={HandCoins}
                    tone="danger"
                    value={
                        <StatValue
                            amount={naira(owed.amountKobo)}
                            detail={orders(owed.orderCount)}
                        />
                    }
                />
                <StatCard
                    label="Transfers to confirm"
                    fitChars={String(pendingTransfers.count).length}
                    icon={Landmark}
                    tone="warning"
                    value={
                        <StatValue
                            amount={String(pendingTransfers.count)}
                            detail={naira(pendingTransfers.amountKobo)}
                        />
                    }
                />
            </div>
            <div className={styles.grid}>
                <RecentOrdersCard overview={query.data} />
                <LowStockCard lowStock={query.data.lowStock} />
            </div>
            <p className={styles.footnote}>
                Sales count orders recorded, not cancelled. Money is counted once a payment is
                confirmed. <Link href="/dashboard/orders">See all orders</Link>
            </p>
        </div>
    );
}
