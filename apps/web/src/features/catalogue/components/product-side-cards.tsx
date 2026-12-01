"use client";

import { Info } from "lucide-react";
import styles from "./product-sidebar.module.css";

export function ProductTipsCard() {
    return (
        <section className={styles.tips} aria-labelledby="tips-title">
            <h2 id="tips-title" className={styles.tipsTitle}>
                <Info size={20} aria-hidden /> Product Tips
            </h2>
            <p>
                Use clear, high-quality images, a detailed description, and accurate options to
                improve conversions.
            </p>
        </section>
    );
}
