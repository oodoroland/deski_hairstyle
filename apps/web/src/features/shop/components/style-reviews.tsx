import Link from "next/link";
import type { PublicReview } from "../shop-schemas";
import { ReviewTile } from "./review-tile";
import styles from "./style-reviews.module.css";

/** Customers wearing this style, on its page: left out until there is one. */
export function StyleReviews({ reviews }: { reviews: PublicReview[] }) {
    if (!reviews.length) return null;
    return (
        <section className={styles.section} aria-labelledby="style-reviews-title">
            <div className={styles.head}>
                <h2 id="style-reviews-title" className={styles.title}>
                    Worn by our customers
                </h2>
                <Link href="/reviews" className={styles.all}>
                    See all looks
                </Link>
            </div>
            <ul className={styles.row}>
                {reviews.map((review) => (
                    <li key={review.id}>
                        <ReviewTile review={review} showStyle={false} />
                    </li>
                ))}
            </ul>
        </section>
    );
}
