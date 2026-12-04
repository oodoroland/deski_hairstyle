import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ShopProvider } from "@/features/shop/shop-context";
import type { Shop } from "@/features/shop/shop-schemas";
import { ApiError } from "@/lib/api-error";
import { BuyerReviewForm } from "./buyer-review-form";

const sendBuyerReview = vi.fn();
vi.mock("../review-link-api", () => ({
    sendBuyerReview: (...args: unknown[]) => sendBuyerReview(...args),
    linkSignaturePath: (token: string) => `/review-links/${token}/upload-signature`,
}));

// Uploads go to Cloudinary; here one tap stands in for a finished photo.
const mediaField = vi.fn();
vi.mock("./review-media-field", () => ({
    ReviewMediaField: (props: { onChange: (files: unknown[]) => void; signaturePath: string }) => {
        mediaField(props);
        return (
            <button
                type="button"
                onClick={() =>
                    props.onChange([
                        {
                            kind: "IMAGE",
                            upload: { publicId: "deski/reviews/a", version: 1, signature: "s" },
                            previewUrl: "",
                            durationSec: null,
                        },
                    ])
                }
            >
                Add test photo
            </button>
        );
    },
}));

const shop = {
    name: "Deski Hairstyle",
    whatsappPhone: null,
} as Shop;

function renderForm() {
    render(
        <ShopProvider shop={shop}>
            <BuyerReviewForm
                token="tok"
                link={{
                    firstName: "Ada",
                    style: { name: "Body Wave" },
                    expiresAt: "2027-01-03T10:00:00.000Z",
                }}
            />
        </ShopProvider>,
    );
}

beforeEach(() => {
    sendBuyerReview.mockReset();
    mediaField.mockReset();
    window.scrollTo = vi.fn();
});

describe("BuyerReviewForm", () => {
    it("greets the buyer by first name and signs uploads with their link", () => {
        renderForm();
        expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
            "How did it turn out, Ada?",
        );
        expect(screen.getByText("Body Wave")).toBeVisible();
        expect(screen.getByRole("textbox", { name: "Your first name" })).toHaveValue("Ada");
        expect(mediaField).toHaveBeenCalledWith(
            expect.objectContaining({ signaturePath: "/review-links/tok/upload-signature" }),
        );
    });

    it("asks for what is missing, consent included, before sending", async () => {
        renderForm();
        await userEvent.click(screen.getByRole("button", { name: "Share my look" }));
        expect(screen.getByText("Tell us, in a few words, how you feel in it.")).toBeVisible();
        expect(screen.getByText("Tick the box so we can share your look.")).toBeVisible();
        expect(sendBuyerReview).not.toHaveBeenCalled();
    });

    it("sends the review and thanks the buyer", async () => {
        sendBuyerReview.mockResolvedValue(undefined);
        renderForm();
        await userEvent.click(screen.getByRole("button", { name: "Add test photo" }));
        await userEvent.type(
            screen.getByRole("textbox", { name: /How does it make you feel/ }),
            "So soft!",
        );
        await userEvent.click(screen.getByRole("checkbox", { name: /can share my photos/ }));
        await userEvent.click(screen.getByRole("button", { name: "Share my look" }));

        expect(sendBuyerReview).toHaveBeenCalledWith("tok", {
            name: "Ada",
            quote: "So soft!",
            consent: true,
            media: [{ kind: "IMAGE", publicId: "deski/reviews/a", version: 1, signature: "s" }],
        });
        expect(await screen.findByRole("heading", { name: "Thank you, Ada!" })).toBeVisible();
    });

    it("shows why the shop refused it", async () => {
        sendBuyerReview.mockRejectedValue(
            new ApiError(
                410,
                "LINK_EXPIRED",
                "This review link has expired. Ask the shop for a new one.",
            ),
        );
        renderForm();
        await userEvent.click(screen.getByRole("button", { name: "Add test photo" }));
        await userEvent.type(
            screen.getByRole("textbox", { name: /How does it make you feel/ }),
            "So soft!",
        );
        await userEvent.click(screen.getByRole("checkbox", { name: /can share my photos/ }));
        await userEvent.click(screen.getByRole("button", { name: "Share my look" }));
        expect(await screen.findByRole("alert")).toHaveTextContent("This review link has expired.");
    });
});
