import { Crown } from "lucide-react";
import type { Customer } from "../order-schemas";
import styles from "./customer-list.module.css";

/** "Chidinma Ibe" becomes "CI": up to two initials, for the avatar circle. */
export function initials(name: string): string {
    const letters = name
        .trim()
        .split(/\s+/)
        .map((word) => word[0] ?? "")
        .join("");
    return (letters[0] ?? "") + (letters.length > 1 ? letters[letters.length - 1]! : "");
}

/** VIP outranks Repeat; a first-time customer gets no badge. */
export function CustomerBadge({ customer }: { customer: Pick<Customer, "isVip" | "isRepeat"> }) {
    if (customer.isVip) {
        return (
            <span className={styles.vip}>
                <Crown size={12} aria-hidden /> VIP
            </span>
        );
    }
    if (customer.isRepeat) return <span className={styles.repeat}>Repeat</span>;
    return null;
}

type CustomerIdentityProps = {
    customer: Pick<Customer, "name" | "isVip" | "isRepeat">;
    size?: "md" | "lg";
};

/** Initials avatar, name and badge, as shown in the list and on the customer page. */
export function CustomerIdentity({ customer, size = "md" }: CustomerIdentityProps) {
    return (
        <span className={styles.identity} data-size={size}>
            <span className={styles.avatar} aria-hidden>
                {initials(customer.name).toUpperCase()}
            </span>
            <span className={styles.identityText}>
                <span className={styles.name}>{customer.name}</span>
                <CustomerBadge customer={customer} />
            </span>
        </span>
    );
}
