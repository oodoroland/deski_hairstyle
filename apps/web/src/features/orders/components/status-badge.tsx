import { STATUS_LABELS, type OrderStatus } from "../order-schemas";
import styles from "./order-badges.module.css";

/** Pending (amber, needs action), Completed (green), Cancelled (grey). */
export function StatusBadge({ status }: { status: OrderStatus }) {
    return (
        <span className={styles.badge} data-status={status}>
            {STATUS_LABELS[status]}
        </span>
    );
}
