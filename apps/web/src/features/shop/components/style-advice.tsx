import { WhatsAppIcon } from "@/components/ui/brand-icons";
import { adviceMessage, whatsAppLink } from "../order-message";
import styles from "./style-filters.module.css";

/** At the foot of the filters on wide screens: a person to help choose, on WhatsApp. */
export function StyleAdvice({ whatsappPhone }: { whatsappPhone: string | null }) {
    if (!whatsappPhone) return null;
    return (
        <a
            className={styles.advice}
            href={whatsAppLink(whatsappPhone, adviceMessage())}
            target="_blank"
            rel="noopener noreferrer"
        >
            <strong className={styles.adviceTitle}>Not sure which hair suits you?</strong>
            <span className={styles.adviceText}>
                Tell us your look and budget. We reply on WhatsApp.
            </span>
            <span className={styles.adviceButton}>
                <WhatsAppIcon size={18} />
                Ask for advice
            </span>
        </a>
    );
}
