"use client";

import { Alert } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { errorMessage } from "@/lib/api-error";
import { formatDateTime } from "@/lib/format-date";
import { useMovements } from "../inventory-queries";
import styles from "./inventory.module.css";

const REASON_LABELS: Record<string, string> = {
    RESTOCK: "Restock",
    ADJUSTMENT: "Adjustment",
    SALE: "Sale",
};

/** Latest 50 stock changes for one variant, newest first. */
export function MovementHistory({ variantId }: { variantId: string }) {
    const query = useMovements(variantId);

    if (query.isPending) {
        return (
            <div className={styles.panel} aria-busy="true">
                <span className="visually-hidden">Loading history…</span>
                {[1, 2, 3].map((line) => (
                    <Skeleton key={line} width={`${90 - line * 15}%`} />
                ))}
            </div>
        );
    }
    if (query.isError) return <Alert>{errorMessage(query.error)}</Alert>;

    const { items, total } = query.data;
    if (items.length === 0) return <p className={styles.muted}>No stock changes yet.</p>;

    return (
        <div className={styles.panel}>
            <ol className={styles.history} aria-label="Stock history">
                {items.map((movement) => (
                    <li key={movement.id} className={styles.historyItem}>
                        <span className={movement.delta > 0 ? styles.increase : styles.decrease}>
                            {movement.delta > 0 ? `+${movement.delta}` : movement.delta}
                        </span>
                        <span>
                            {REASON_LABELS[movement.reason] ?? movement.reason}
                            {movement.note && (
                                <span className={styles.muted}> · {movement.note}</span>
                            )}
                        </span>
                        <span className={styles.muted}>{movement.onHandAfter} on hand after</span>
                        <time className={styles.muted} dateTime={movement.createdAt}>
                            {formatDateTime(movement.createdAt)}
                        </time>
                    </li>
                ))}
            </ol>
            {total > items.length && (
                <p className={styles.muted}>
                    Showing the latest {items.length} of {total} changes.
                </p>
            )}
        </div>
    );
}
