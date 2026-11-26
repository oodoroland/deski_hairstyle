import { Scissors } from "lucide-react";
import styles from "./brand-logo.module.css";

export function BrandLogo() {
    return (
        <div className={styles.brand}>
            <span className={styles.mark} aria-hidden>
                <Scissors size="48%" strokeWidth={1.75} />
            </span>
            <p className={styles.name}>Deski Hairstyle</p>
            <p className={styles.tagline}>Admin Console</p>
        </div>
    );
}
