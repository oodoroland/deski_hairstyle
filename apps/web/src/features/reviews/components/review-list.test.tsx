import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithQuery } from "@/test/render-with-query";
import type { Review } from "../review-schemas";
import { ReviewList } from "./review-list";

const api = {
    listReviews: vi.fn(),
    createReview: vi.fn(),
    setReviewApproved: vi.fn(),
    deleteReview: vi.fn(),
};
vi.mock("../reviews-api", () => ({
    listReviews: (...args: unknown[]) => api.listReviews(...args),
    createReview: (...args: unknown[]) => api.createReview(...args),
    setReviewApproved: (...args: unknown[]) => api.setReviewApproved(...args),
    deleteReview: (...args: unknown[]) => api.deleteReview(...args),
}));

const review = (extra: Partial<Review> = {}): Review => ({
    id: "r1",
    status: "PENDING",
    source: "BUYER",
    name: "Ada",
    quote: "So soft and full!",
    createdAt: "2026-12-04T10:00:00.000Z",
    product: { id: "p1", name: "Body Wave", slug: "body-wave" },
    media: [
        {
            id: "m1",
            kind: "VIDEO",
            status: "READY",
            thumbUrl: "https://res.cloudinary.com/demo/t.jpg",
            url: "https://res.cloudinary.com/demo/v.mp4",
            posterUrl: null,
        },
    ],
    ...extra,
});

beforeEach(() => {
    Object.values(api).forEach((fn) => fn.mockReset());
    api.listReviews.mockImplementation(async (status: string) => ({
        reviews: status === "PENDING" ? [review()] : [],
    }));
    api.setReviewApproved.mockResolvedValue({ review: review({ status: "APPROVED" }) });
});

describe("ReviewList", () => {
    it("shows what waits, with where it came from, and approves it", async () => {
        const user = userEvent.setup();
        renderWithQuery(<ReviewList />);
        expect(await screen.findByText(/No reviews on your website yet/)).toBeVisible();

        await user.click(screen.getByRole("button", { name: "Waiting for approval" }));
        const list = await screen.findByRole("list", { name: "Waiting for approval" });
        expect(within(list).getByText(/So soft and full!/)).toBeVisible();
        expect(within(list).getByText(/Sent by the buyer/)).toBeVisible();
        expect(within(list).getByText("Body Wave")).toBeVisible();

        await user.click(within(list).getByRole("button", { name: "Approve" }));
        await waitFor(() => expect(api.setReviewApproved).toHaveBeenCalledWith("r1", true));
    });

    it("asks for the name, the words and a file before sending anything", async () => {
        const user = userEvent.setup();
        renderWithQuery(<ReviewList />);
        await user.click(screen.getByRole("button", { name: "Add a review" }));
        const dialog = await screen.findByRole("dialog", { name: "Add a customer review" });
        await user.click(within(dialog).getByRole("button", { name: "Add review" }));
        expect(within(dialog).getByText("Give the customer's first name.")).toBeVisible();
        expect(within(dialog).getByText("Add what they said.")).toBeVisible();
        expect(within(dialog).getByText("Add the photo or video they sent.")).toBeVisible();
        expect(api.createReview).not.toHaveBeenCalled();
    });
});
