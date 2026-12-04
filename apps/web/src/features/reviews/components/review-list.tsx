"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { errorMessage } from "@/lib/api-error";
import { useReviews } from "../review-queries";
import type { ReviewStatus } from "../review-schemas";
import { ReviewCard } from "./review-card";
import { ReviewForm } from "./review-form";
import styles from "./reviews.module.css";

const TABS: { status: ReviewStatus; label: string; empty: string }[] = [
    {
        status: "APPROVED",
        label: "On your website",
        empty: "No reviews on your website yet. Add one a customer sent you.",
    },
    {
        status: "PENDING",
        label: "Waiting for approval",
        empty: "Nothing waiting. Reviews buyers send, or ones you take down, show here.",
    },
];

/** Reviews on the website, and those waiting; add one a customer sent. */
export function ReviewList() {
    const [status, setStatus] = useState<ReviewStatus>("APPROVED");
    const [adding, setAdding] = useState(false);
    const reviews = useReviews(status);
    const tab = TABS.find((t) => t.status === status)!;
    const items = reviews.data?.reviews ?? [];

    return (
        <div className={styles.page}>
            <div className={styles.toolbar}>
                <div className={styles.tabs} role="group" aria-label="Show">
                    {TABS.map((t) => (
                        <button
                            key={t.status}
                            type="button"
                            className={styles.tab}
                            aria-pressed={t.status === status}
                            onClick={() => setStatus(t.status)}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>
                <Button icon={Plus} onClick={() => setAdding(true)}>
                    Add a review
                </Button>
            </div>

            {reviews.isError ? (
                <Alert
                    action={
                        <Button variant="secondary" onClick={() => reviews.refetch()}>
                            Retry
                        </Button>
                    }
                >
                    {errorMessage(reviews.error)}
                </Alert>
            ) : reviews.isPending ? (
                <div className={styles.list} aria-busy="true">
                    <span className="visually-hidden">Loading reviews…</span>
                    {[0, 1, 2].map((n) => (
                        <Skeleton key={n} height={104} />
                    ))}
                </div>
            ) : items.length === 0 ? (
                <p className={styles.empty}>{tab.empty}</p>
            ) : (
                <ul className={styles.list} aria-label={tab.label}>
                    {items.map((review) => (
                        <ReviewCard key={review.id} review={review} />
                    ))}
                </ul>
            )}

            <ReviewForm open={adding} onClose={() => setAdding(false)} />
        </div>
    );
}
