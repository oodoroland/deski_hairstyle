import { TRUST_ICON_COMPONENTS } from "@/features/settings/components/trust-icons";
import type { ShopTrustItem } from "../shop-schemas";
import styles from "./trust-strip.module.css";

/** Delivery, payment, returns: the promises set in Settings. */
export function TrustStrip({ items }: { items: ShopTrustItem[] }) {
    if (!items.length) return null;
    return (
        <ul className={styles.trust} aria-label="Shopping with us">
            {items.map((item) => {
                const Icon = TRUST_ICON_COMPONENTS[item.icon];
                return (
                    <li key={`${item.icon}-${item.title}`}>
                        <Icon size={20} aria-hidden />
                        <span>
                            <strong>{item.title}</strong>
                            {item.text && <span className={styles.trustText}>{item.text}</span>}
                        </span>
                    </li>
                );
            })}
        </ul>
    );
}
