import { Check } from "lucide-react";
import styles from "./style-details.module.css";

/** The owner's selling points and description. */
export function StyleDetails({
    features,
    description,
}: {
    features: string[];
    description: string;
}) {
    if (!features.length && !description) return null;
    return (
        <div className={styles.details}>
            <h2 className={styles.detailsTitle}>About this style</h2>
            {features.length > 0 && (
                <ul className={styles.features}>
                    {features.map((feature) => (
                        <li key={feature}>
                            <Check size={16} aria-hidden />
                            {feature}
                        </li>
                    ))}
                </ul>
            )}
            {description && (
                <div
                    className={styles.description}
                    // Sanitised by the API when the owner saves it (allowlisted tags only).
                    dangerouslySetInnerHTML={{ __html: description }}
                />
            )}
        </div>
    );
}
