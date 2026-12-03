import type { CSSProperties, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import styles from "./stat-card.module.css";

type StatCardProps = {
    label: string;
    value: ReactNode;
    icon: LucideIcon;
    tone?: "primary" | "success" | "warning" | "danger";
    /** Characters in the main figure, when `value` is not plain text; sizes it to fit. */
    fitChars?: number;
};

/**
 * Label and icon on top, the figure below at the card's full width. The figure
 * is sized by its own length, so short amounts stay large and long ones still fit.
 */
export function StatCard({ label, value, icon: Icon, tone = "primary", fitChars }: StatCardProps) {
    const chars =
        fitChars ??
        (typeof value === "string" || typeof value === "number" ? String(value).length : 8);
    return (
        <div className={`${styles.card} ${styles[tone]}`}>
            <div className={styles.top}>
                <p className={styles.label}>{label}</p>
                <span className={styles.icon} aria-hidden>
                    <Icon size={17} strokeWidth={1.75} />
                </span>
            </div>
            <div className={styles.value} style={{ "--chars": chars } as CSSProperties}>
                {value}
            </div>
        </div>
    );
}
