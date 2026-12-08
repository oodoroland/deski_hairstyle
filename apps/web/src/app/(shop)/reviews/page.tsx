import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Camera } from "lucide-react";
import { ReviewTile } from "@/features/shop/components/review-tile";
import messageStyles from "@/features/shop/components/shop-message.module.css";
import styles from "@/features/shop/components/reviews-wall.module.css";
import { ALL_REVIEWS, getShop, listReviews } from "@/features/shop/shop-api";

export async function generateMetadata(): Promise<Metadata> {
    const shop = await getShop();
    const description = `Photos and videos from ${shop.name} customers, in the hair they bought.`;
    return {
        title: "Looks, Worn and Loved",
        description,
    };
}

/** Every approved customer look, newest first (ADR-027); "Watch Reviews" on the home page opens it. */
export default async function ReviewsPage() {
    const reviews = await listReviews(ALL_REVIEWS);

    if (!reviews.length) {
        return (
            <main className={messageStyles.message}>
                <Camera size={36} aria-hidden />
                <h1>Customer looks are on their way</h1>
                <p>Photos and videos from our customers will show here soon.</p>
                <Link href="/styles" className={messageStyles.retry}>
                    See our styles
                </Link>
            </main>
        );
    }

    return (
        <main className={styles.page}>
            <header className={styles.intro}>
                <p className={styles.eyebrow}>Real customers</p>
                <h1 className={styles.title}>Looks, Worn and Loved</h1>
                <p className={styles.lead}>
                    Photos and videos our customers sent us, in the hair they bought. Tap a video to
                    watch it.
                </p>
            </header>
            <ul className={styles.grid}>
                {reviews.map((review) => (
                    <li key={review.id}>
                        <ReviewTile review={review} />
                    </li>
                ))}
            </ul>
            <div className={styles.end}>
                <p>Ready for a look of your own?</p>
                <Link href="/styles" className={styles.cta}>
                    Find your style
                    <ArrowRight size={18} aria-hidden />
                </Link>
            </div>
        </main>
    );
}
