"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Check, Copy, Link2, MessageSquareQuote } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { createReviewLink, reviewLinkPath } from "@/features/reviews/review-link-api";
import { errorMessage } from "@/lib/api-error";
import { formatDate } from "@/lib/format-date";
import { whatsAppLink, type Order } from "../order-schemas";
import cardStyles from "./order-view.module.css";
import styles from "./order-review-link.module.css";

type CreatedLink = { url: string; expiresAt: string };

/** The message the owner sends with the link; they can still edit it in WhatsApp. */
export function reviewMessage(customerName: string, url: string): string {
    const firstName = customerName.trim().split(/\s+/)[0] ?? "";
    return (
        `Hi ${firstName}, thank you for shopping with us! We would love to see how your hair turned out. ` +
        `When you have a minute, share a photo of you in it here: ${url}`
    );
}

/**
 * Get a review link for this order and send it to the buyer. What they send
 * waits on the Reviews page for approval (ADR-027).
 */
export function OrderReviewLink({ order }: { order: Order }) {
    const [link, setLink] = useState<CreatedLink | null>(null);
    const create = useMutation({
        mutationFn: () => createReviewLink(order.id),
        onSuccess: ({ token, expiresAt }) =>
            setLink({ url: `${window.location.origin}${reviewLinkPath(token)}`, expiresAt }),
    });

    return (
        <section className={cardStyles.card} aria-labelledby="order-review-title">
            <h2 id="order-review-title" className={cardStyles.cardHeader}>
                <MessageSquareQuote size={20} aria-hidden /> Customer Review
            </h2>
            <div className={cardStyles.sideBody}>
                <p className={cardStyles.muted}>
                    Send the buyer a link to share a photo or video of their hair. You approve it
                    before it shows on your website.
                </p>
                {create.isError && <Alert>{errorMessage(create.error)}</Alert>}
                <Button
                    variant="secondary"
                    icon={Link2}
                    isLoading={create.isPending}
                    onClick={() => create.mutate()}
                >
                    Get review link
                </Button>
            </div>
            {link && <ReviewLinkModal order={order} link={link} onClose={() => setLink(null)} />}
        </section>
    );
}

function ReviewLinkModal({
    order,
    link,
    onClose,
}: {
    order: Order;
    link: CreatedLink;
    onClose: () => void;
}) {
    const [copied, setCopied] = useState(false);
    const whatsApp = `${whatsAppLink(order.customerPhone)}?text=${encodeURIComponent(
        reviewMessage(order.customerName, link.url),
    )}`;

    async function copy() {
        try {
            await navigator.clipboard.writeText(link.url);
            setCopied(true);
        } catch {
            // No clipboard access (old browser, not https): the link is selectable below.
            setCopied(false);
        }
    }

    return (
        <Modal
            open
            onClose={onClose}
            title="Review link ready"
            description={`Send it to ${order.customerName}. It works for one review, until ${formatDate(link.expiresAt)}.`}
            icon={MessageSquareQuote}
        >
            <div className={styles.body}>
                <input
                    className={styles.url}
                    value={link.url}
                    readOnly
                    aria-label="Review link"
                    onFocus={(event) => event.currentTarget.select()}
                />
                <div className={styles.actions}>
                    <a
                        className={styles.whatsApp}
                        href={whatsApp}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-autofocus
                    >
                        <WhatsAppIcon size={18} /> Send on WhatsApp
                    </a>
                    <Button variant="secondary" icon={copied ? Check : Copy} onClick={copy}>
                        {copied ? "Copied" : "Copy link"}
                    </Button>
                </div>
                <p className={styles.note}>
                    Getting a new link stops this one. Their review waits on the Reviews page for
                    you to approve.
                </p>
            </div>
        </Modal>
    );
}
