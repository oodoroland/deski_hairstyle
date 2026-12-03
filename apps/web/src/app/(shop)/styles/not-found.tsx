import { SearchX } from "lucide-react";
import styles from "@/features/shop/components/shop-message.module.css";

export default function StyleNotFound() {
    return (
        <main className={styles.message}>
            <SearchX size={36} aria-hidden />
            <h1>This style is not available</h1>
            <p>It may have sold out or been taken down. Check the link, or ask us on WhatsApp.</p>
        </main>
    );
}
