"use client";

import { RefreshCcw, WifiOff } from "lucide-react";
import styles from "@/features/shop/components/shop-message.module.css";

/** The shop API did not answer. Usually a passing network problem: offer a retry. */
export default function StyleError({ reset }: { reset: () => void }) {
    return (
        <main className={styles.message}>
            <WifiOff size={36} aria-hidden />
            <h1>We could not load this page</h1>
            <p>Check your connection and try again.</p>
            <button type="button" className={styles.retry} onClick={reset}>
                <RefreshCcw size={18} aria-hidden />
                Try again
            </button>
        </main>
    );
}
