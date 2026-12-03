import type { ReactNode } from "react";
import { CircleAlert } from "lucide-react";
import styles from "./alert.module.css";

/** Inline error for a failed load or action. Announced by screen readers. */
export function Alert({ children, action }: { children: ReactNode; action?: ReactNode }) {
    return (
        <div role="alert" className={styles.alert}>
            <CircleAlert size={18} aria-hidden />
            <span className={styles.message}>{children}</span>
            {action}
        </div>
    );
}
