"use client";

import { useState } from "react";
import Link from "next/link";
import { Play } from "lucide-react";
import type { PublicReview } from "../shop-schemas";
import styles from "./review-tile.module.css";

/**
 * A customer's photo or video with their words over it. A video starts in
 * place when tapped, so the shopper never leaves the page; only then is it
 * downloaded. On the style's own page the link to it is left out.
 */
export function ReviewTile({
    review,
    showStyle = true,
}: {
    review: PublicReview;
    showStyle?: boolean;
}) {
    const [playing, setPlaying] = useState(false);
    const [first] = review.media;
    if (!first) return null;
    const isVideo = first.kind === "VIDEO";

    return (
        <figure className={styles.tile}>
            {playing ? (
                <video
                    className={styles.media}
                    src={first.url}
                    poster={first.posterUrl ?? undefined}
                    controls
                    autoPlay
                    playsInline
                    aria-label={`${review.name}'s video review`}
                />
            ) : (
                <>
                    {/* oxlint-disable-next-line nextjs/no-img-element -- Cloudinary sizes, compresses and watermarks it */}
                    <img
                        className={styles.media}
                        src={first.cardUrl}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        width={480}
                        height={600}
                    />
                    {isVideo && (
                        <button
                            type="button"
                            className={styles.play}
                            onClick={() => setPlaying(true)}
                            aria-label={`Play ${review.name}'s video review`}
                        >
                            <Play size={22} fill="currentColor" aria-hidden />
                        </button>
                    )}
                </>
            )}
            {!playing && (
                <figcaption className={styles.caption}>
                    <blockquote className={styles.quote}>&ldquo;{review.quote}&rdquo;</blockquote>
                    <span className={styles.who}>
                        {review.name}
                        {showStyle && review.style && (
                            <>
                                {" "}
                                &middot;{" "}
                                <Link
                                    href={`/styles/${review.style.slug}`}
                                    className={styles.styleLink}
                                >
                                    {review.style.name}
                                </Link>
                            </>
                        )}
                    </span>
                </figcaption>
            )}
        </figure>
    );
}
