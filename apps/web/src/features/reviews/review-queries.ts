"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/components/ui/toast";
import { listProducts } from "@/features/catalogue/catalogue-api";
import type { ReviewStatus } from "./review-schemas";
import {
    createReview,
    deleteReview,
    listReviews,
    setReviewApproved,
    type NewReview,
} from "./reviews-api";

export const reviewKeys = {
    all: ["reviews"] as const,
    list: (status: ReviewStatus) => ["reviews", "list", status] as const,
};

/** Converting videos become ready by asking again; poll gently while any are. */
const CONVERTING_POLL_MS = 5000;

export function useReviews(status: ReviewStatus) {
    return useQuery({
        queryKey: reviewKeys.list(status),
        queryFn: ({ signal }) => listReviews(status, signal),
        refetchInterval: (query) =>
            query.state.data?.reviews.some((r) => r.media.some((m) => m.status === "PROCESSING"))
                ? CONVERTING_POLL_MS
                : false,
    });
}

export function useCreateReview() {
    const client = useQueryClient();
    const toast = useToast();
    return useMutation({
        mutationFn: (review: NewReview) => createReview(review),
        onSuccess: ({ review }) => {
            void client.invalidateQueries({ queryKey: reviewKeys.all });
            toast.success("Review added", `${review.name}'s review is now on your website.`);
        },
    });
}

export function useSetReviewApproved() {
    const client = useQueryClient();
    const toast = useToast();
    return useMutation({
        mutationFn: ({ id, approved }: { id: string; approved: boolean }) =>
            setReviewApproved(id, approved),
        onSuccess: ({ review }) => {
            void client.invalidateQueries({ queryKey: reviewKeys.all });
            toast.success(
                review.status === "APPROVED" ? "Review approved" : "Review taken down",
                review.status === "APPROVED"
                    ? `${review.name}'s review is now on your website.`
                    : `${review.name}'s review is off your website and waits under "Waiting".`,
            );
        },
    });
}

export function useDeleteReview() {
    const client = useQueryClient();
    const toast = useToast();
    return useMutation({
        mutationFn: (review: { id: string; name: string }) => deleteReview(review.id),
        onSuccess: (_, review) => {
            void client.invalidateQueries({ queryKey: reviewKeys.all });
            toast.success("Review deleted", `${review.name}'s review and its files are gone.`);
        },
    });
}

/** Styles matching a name, for linking a review to what the customer bought. */
export function useStyleSearch(query: string) {
    return useQuery({
        queryKey: ["reviews", "style-search", query],
        queryFn: ({ signal }) =>
            listProducts(
                { page: 1, q: query, categoryId: "", status: "", sort: "name", dir: "asc" },
                signal,
            ),
        enabled: query.length > 0,
        staleTime: 30_000,
    });
}
