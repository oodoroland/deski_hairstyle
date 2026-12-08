import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { HOME_REVIEWS, listReviews } from "@/features/shop/shop-api";
import sectionStyles from "./home-section.module.css";
import styles from "./customer-reviews.module.css";
import { ReviewTile } from "@/features/shop/components/review-tile";

/**
 * Real customers in the hair they bought: approved reviews only (ADR-027),
 * newest first. Left out until there is one.
 */
export async function CustomerReviews() {
    const reviews = await listReviews(HOME_REVIEWS);
    if (!reviews.length) return null;

    return (
        <section className={sectionStyles.section} aria-labelledby="reviews-title">
            <div className={styles.frame}>
                <div className={styles.intro}>
                    <p className={styles.eyebrow}>Real customers</p>
                    <h2 id="reviews-title" className={styles.title}>
                        Looks, Worn <span>and Loved</span>
                    </h2>
                    <p className={styles.lead}>See how our wigs look in real life.</p>
                    <Link href="/reviews" className={styles.watch}>
                        Watch Reviews
                        <ArrowRight size={16} aria-hidden />
                    </Link>
                </div>
                <ul className={styles.row}>
                    {reviews.map((review) => (
                        <li key={review.id}>
                            <ReviewTile review={review} />
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
}
