"use client";

import { Eye, EyeOff, ImageOff, Loader2, Play, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { formatDate } from "@/lib/format-date";
import { useDeleteReview, useSetReviewApproved } from "../review-queries";
import type { Review } from "../review-schemas";
import styles from "./reviews.module.css";

/** One review: its picture, words, where it came from, and what the owner can do. */
export function ReviewCard({ review }: { review: Review }) {
    const approve = useSetReviewApproved();
    const remove = useDeleteReview();
    const confirm = useConfirm();
    const [first] = review.media;
    const converting = review.media.some((m) => m.status === "PROCESSING");
    const isLive = review.status === "APPROVED";

    async function deleteIt() {
        const ok = await confirm({
            title: `Delete ${review.name}'s review?`,
            message: "The review and its photos or video are deleted for good.",
            confirmLabel: "Delete review",
            tone: "danger",
        });
        if (ok) remove.mutate({ id: review.id, name: review.name });
    }

    return (
        <li className={styles.reviewCard}>
            <span className={styles.reviewThumb}>
                {first ? (
                    // oxlint-disable-next-line nextjs/no-img-element -- Cloudinary sizes it
                    <img src={first.thumbUrl} alt="" loading="lazy" />
                ) : (
                    <ImageOff size={20} aria-hidden />
                )}
                {first?.kind === "VIDEO" && (
                    <span className={styles.playMark} aria-hidden>
                        <Play size={14} fill="currentColor" />
                    </span>
                )}
                {review.media.length > 1 && (
                    <span className={styles.moreMark}>+{review.media.length - 1}</span>
                )}
            </span>
            <div className={styles.reviewText}>
                <p className={styles.reviewQuote}>&ldquo;{review.quote}&rdquo;</p>
                <p className={styles.reviewMeta}>
                    <strong>{review.name}</strong>
                    {review.product && <span>{review.product.name}</span>}
                    <span>
                        {review.source === "BUYER" ? "Sent by the buyer" : "Added by you"},{" "}
                        {formatDate(review.createdAt)}
                    </span>
                </p>
                {converting && (
                    <p className={styles.converting}>
                        <Loader2 size={14} aria-hidden className={styles.spin} /> Video still
                        processing. It shows on your website once ready.
                    </p>
                )}
            </div>
            <div className={styles.reviewActions}>
                <Button
                    variant={isLive ? "secondary" : "primary"}
                    icon={isLive ? EyeOff : Eye}
                    isLoading={approve.isPending}
                    onClick={() => approve.mutate({ id: review.id, approved: !isLive })}
                >
                    {isLive ? "Take down" : "Approve"}
                </Button>
                <Button
                    variant="secondary"
                    icon={Trash2}
                    isLoading={remove.isPending}
                    onClick={deleteIt}
                    aria-label={`Delete ${review.name}'s review`}
                >
                    Delete
                </Button>
            </div>
        </li>
    );
}
