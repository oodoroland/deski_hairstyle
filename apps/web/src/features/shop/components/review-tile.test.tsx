import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { PublicReview } from "@/features/shop/shop-schemas";
import { ReviewTile } from "./review-tile";

const review: PublicReview = {
    id: "r1",
    name: "Ada",
    quote: "Natural hairline and easy to wear.",
    style: { name: "Body Wave", slug: "body-wave" },
    media: [
        {
            kind: "VIDEO",
            url: "https://res.cloudinary.com/demo/v.mp4",
            posterUrl: "https://res.cloudinary.com/demo/p.jpg",
            cardUrl: "https://res.cloudinary.com/demo/c.jpg",
            width: 1080,
            height: 1920,
        },
    ],
};

describe("ReviewTile", () => {
    it("shows the words and the style, and plays the video in place only when asked", () => {
        const { container } = render(<ReviewTile review={review} />);
        expect(screen.getByText(/Natural hairline/)).toBeVisible();
        expect(screen.getByRole("link", { name: "Body Wave" })).toHaveAttribute(
            "href",
            "/styles/body-wave",
        );
        expect(container.querySelector("video")).toBeNull();

        fireEvent.click(screen.getByRole("button", { name: "Play Ada's video review" }));
        expect(container.querySelector("video")).toHaveAttribute("src", review.media[0]!.url);
    });
});
