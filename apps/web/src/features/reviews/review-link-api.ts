import { z } from "zod";
import { apiRequest } from "@/lib/api-client";
import { env } from "@/lib/env";
import type { NewReview } from "./reviews-api";

const createdLinkSchema = z.object({ token: z.string(), expiresAt: z.string() });

/** A new review link for the order; any earlier link stops working. */
export function createReviewLink(orderId: string) {
    return apiRequest(`/admin/orders/${orderId}/review-link`, {
        method: "POST",
        schema: createdLinkSchema,
    });
}

export const reviewLinkPath = (token: string) => `/review/${token}`;
export const linkSignaturePath = (token: string) =>
    `/review-links/${encodeURIComponent(token)}/upload-signature`;

const linkSchema = z.object({
    firstName: z.string(),
    style: z.object({ name: z.string() }).nullable(),
    expiresAt: z.string(),
});
export type ReviewLink = z.infer<typeof linkSchema>;

/** Why a link cannot be used, as the buyer's page tells it. */
export type ClosedLink = "unknown" | "sent" | "expired";

/**
 * Server only: the buyer's link, never cached (it changes once they send).
 * The token is the only key, so it is never logged.
 */
export async function getReviewLink(
    token: string,
): Promise<{ link: ReviewLink } | { closed: ClosedLink }> {
    const response = await fetch(
        `${env.NEXT_PUBLIC_API_URL}/review-links/${encodeURIComponent(token)}`,
        {
            headers: { Accept: "application/json" },
            cache: "no-store",
            signal: AbortSignal.timeout(10_000),
        },
    );
    if (response.status === 404) return { closed: "unknown" };
    if (response.status === 409) return { closed: "sent" };
    if (response.status === 410) return { closed: "expired" };
    if (!response.ok) throw new Error(`Review link answered ${response.status}.`);
    return { link: z.object({ link: linkSchema }).parse(await response.json()).link };
}

export type BuyerReview = Omit<NewReview, "productId"> & { consent: boolean };

export function sendBuyerReview(token: string, review: BuyerReview) {
    return apiRequest(`/review-links/${encodeURIComponent(token)}`, {
        method: "POST",
        json: review,
    });
}
