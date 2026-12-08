import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api-error";
import { renderWithQuery } from "@/test/render-with-query";
import type { Order } from "../order-schemas";
import { OrderReviewLink, reviewMessage } from "./order-review-link";

const createReviewLink = vi.fn();
vi.mock("@/features/reviews/review-link-api", () => ({
    createReviewLink: (...args: unknown[]) => createReviewLink(...args),
    reviewLinkPath: (token: string) => `/review/${token}`,
}));

const order = {
    id: "order-1",
    status: "COMPLETED",
    customerName: "Ada Obi",
    customerPhone: "+2348031234567",
} as Order;

beforeEach(() => {
    createReviewLink.mockReset();
});

describe("OrderReviewLink", () => {
    it("gets a link for the order, ready to copy or send on WhatsApp", async () => {
        createReviewLink.mockResolvedValue({
            token: "tok",
            expiresAt: "2027-01-03T10:00:00.000Z",
        });
        renderWithQuery(<OrderReviewLink order={order} />);
        await userEvent.click(screen.getByRole("button", { name: "Get review link" }));

        const dialog = await screen.findByRole("dialog", { name: "Review link ready" });
        expect(createReviewLink).toHaveBeenCalledWith("order-1");
        const url = `${window.location.origin}/review/tok`;
        expect(screen.getByRole("textbox", { name: "Review link" })).toHaveValue(url);
        expect(dialog).toHaveTextContent("It works for one review, until");
        const whatsApp = screen.getByRole("link", { name: /Send on WhatsApp/ });
        expect(whatsApp).toHaveAttribute(
            "href",
            `https://wa.me/2348031234567?text=${encodeURIComponent(reviewMessage("Ada Obi", url))}`,
        );
        expect(reviewMessage("Ada Obi", url)).toMatch(/^Hi Ada, /);
    });

    it("explains why a link cannot be made", async () => {
        createReviewLink.mockRejectedValue(
            new ApiError(409, "CONFLICT", "This order already has its review."),
        );
        renderWithQuery(<OrderReviewLink order={order} />);
        await userEvent.click(screen.getByRole("button", { name: "Get review link" }));
        expect(await screen.findByRole("alert")).toHaveTextContent(
            "This order already has its review.",
        );
        expect(screen.queryByRole("dialog")).toBeNull();
    });
});
