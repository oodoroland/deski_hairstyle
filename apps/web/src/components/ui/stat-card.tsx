import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import styles from "./stat-card.module.css";

type StatCardProps = {
    label: string;
    value: ReactNode;
    icon: LucideIcon;
    tone?: "primary" | "success" | "warning" | "danger";
};

export function StatCard({ label, value, icon: Icon, tone = "primary" }: StatCardProps) {
    return (
        <div className={`${styles.card} ${styles[tone]}`}>
            <span className={styles.icon} aria-hidden>
                <Icon size={24} strokeWidth={1.75} />
            </span>
            <div>
                <p className={styles.label}>{label}</p>
                <div className={styles.value}>{value}</div>
            </div>
        </div>
    );
}
