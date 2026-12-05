"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import styles from "./style-details.module.css";

/**
 * The owner's selling points and description. A long description shows its
 * first lines with "Read more", so it sits beside the photos without
 * stretching the page; keyed by the style, so a new style starts shortened.
 */
export function StyleDetails({
    features,
    description,
}: {
    features: string[];
    description: string;
}) {
    const textRef = useRef<HTMLDivElement>(null);
    const [isLong, setIsLong] = useState(false);
    const [isOpen, setIsOpen] = useState(false);

    // Long means taller than the shortened box; checked again when the width changes.
    useEffect(() => {
        const text = textRef.current;
        if (!text || typeof ResizeObserver === "undefined") return;
        const observer = new ResizeObserver(() => {
            setIsLong(text.scrollHeight > text.clientHeight + 1);
        });
        observer.observe(text);
        return () => observer.disconnect();
    }, []);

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
                <>
                    <div
                        ref={textRef}
                        id="style-description"
                        className={styles.description}
                        data-short={(!isOpen && isLong) || undefined}
                        data-open={isOpen || undefined}
                        // Sanitised by the API when the owner saves it (allowlisted tags only).
                        dangerouslySetInnerHTML={{ __html: description }}
                    />
                    {(isLong || isOpen) && (
                        <button
                            type="button"
                            className={styles.more}
                            aria-expanded={isOpen}
                            aria-controls="style-description"
                            onClick={() => setIsOpen((open) => !open)}
                        >
                            {isOpen ? "Show less" : "Read more"}
                            <ChevronDown size={16} aria-hidden />
                        </button>
                    )}
                </>
            )}
        </div>
    );
}
