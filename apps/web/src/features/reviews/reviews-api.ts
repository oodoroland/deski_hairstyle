import { apiRequest } from "@/lib/api-client";
import type { UploadResult } from "@/lib/cloudinary-upload";
import {
    reviewListResponseSchema,
    reviewResponseSchema,
    type ReviewStatus,
} from "./review-schemas";

export type NewReview = {
    name: string;
    quote: string;
    productId: string | null;
    media: (UploadResult & { kind: "IMAGE" | "VIDEO" })[];
};

const signalOption = (signal?: AbortSignal) => (signal ? { signal } : {});

export function listReviews(status: ReviewStatus, signal?: AbortSignal) {
    return apiRequest(`/admin/reviews?status=${status}`, {
        schema: reviewListResponseSchema,
        ...signalOption(signal),
    });
}

export function createReview(review: NewReview) {
    return apiRequest("/admin/reviews", {
        method: "POST",
        json: review,
        schema: reviewResponseSchema,
    });
}

/** Approve shows it in the shop; take down sends it back to waiting. */
export function setReviewApproved(id: string, approved: boolean) {
    return apiRequest(`/admin/reviews/${id}/${approved ? "approve" : "unapprove"}`, {
        method: "POST",
        schema: reviewResponseSchema,
    });
}

export function deleteReview(id: string) {
    return apiRequest(`/admin/reviews/${id}`, { method: "DELETE" });
}
