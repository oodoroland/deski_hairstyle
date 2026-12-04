import type { Metadata } from "next";
import Link from "next/link";
import { CircleCheck, Clock, Link2Off, type LucideIcon } from "lucide-react";
import { BuyerReviewForm } from "@/features/reviews/components/buyer-review-form";
import formStyles from "@/features/reviews/components/buyer-review.module.css";
import { getReviewLink, type ClosedLink } from "@/features/reviews/review-link-api";
import styles from "@/features/shop/components/shop-message.module.css";

/**
 * Private to one buyer: kept out of search, and the token in the address is
 * never sent on to other sites as a referrer.
 */
export const metadata: Metadata = {
    title: "Share your look",
    robots: { index: false, follow: false },
    referrer: "no-referrer",
};

/** Tokens are 32 random bytes in base64url (review-link-service.ts in the API). */
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

const CLOSED: Record<ClosedLink, { icon: LucideIcon; title: string; text: string }> = {
    unknown: {
        icon: Link2Off,
        title: "This link is not working",
        text: "Check you opened the whole link from our message, or ask us for a new one.",
    },
    sent: {
        icon: CircleCheck,
        title: "You have already shared your look",
        text: "Thank you, it means a lot to us.",
    },
    expired: {
        icon: Clock,
        title: "This link has expired",
        text: "Links work for 30 days. Send us a message and we will gladly send you a new one.",
    },
};

type ReviewPageProps = { params: Promise<{ token: string }> };

/** The page a buyer opens from the review link the shop sent them (ADR-027). */
export default async function ReviewPage({ params }: ReviewPageProps) {
    const { token } = await params;
    const result = TOKEN_PATTERN.test(token)
        ? await getReviewLink(token)
        : { closed: "unknown" as const };

    if ("closed" in result) {
        const closed = CLOSED[result.closed];
        return (
            <main className={styles.message}>
                <closed.icon size={36} aria-hidden />
                <h1>{closed.title}</h1>
                <p>{closed.text}</p>
                <Link href="/styles" className={styles.retry}>
                    See our styles
                </Link>
            </main>
        );
    }
    return (
        <main className={formStyles.page}>
            <BuyerReviewForm token={token} link={result.link} />
        </main>
    );
}
