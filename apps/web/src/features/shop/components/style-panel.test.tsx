import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { clearBag } from "../bag/bag-store";
import { ShopProvider } from "../shop-context";
import type { Shop, Style, StyleMedia, StyleVariant } from "../shop-schemas";
import { MediaList } from "./media-list";
import { StyleDetails } from "./style-details";
import { StylePanel } from "./style-panel";
import { StyleReviews } from "./style-reviews";

const shop: Shop = {
    name: "Deski Hairstyle",
    tagline: "",
    whatsappPhone: "+2348031234567",
    contactPhone: "",
    instagramHandle: "",
    tiktokHandle: "",
    logoUrl: null,
    trustItems: [{ icon: "TRUCK", title: "Delivery", text: "1 to 3 days" }],
    categories: [],
    looks: [],
    styleCount: 0,
};

const variant = (
    id: string,
    length: string,
    priceKobo: number,
    inStock: boolean,
): StyleVariant => ({
    id,
    options: [{ name: "Length", value: length }],
    priceKobo,
    compareAtPriceKobo: null,
    isDefault: false,
    inStock,
});

const hairStyle: Style = {
    slug: "signature-body-wave",
    name: "Signature Body Wave",
    description: "<p>Soft waves.</p>",
    features: ["HD lace"],
    category: { name: "Body Wave", slug: "body-wave" },
    options: [{ name: "Length", values: ['16"', '24"'] }],
    variants: [
        variant("6f1c2b9e-6a57-4f0e-9a43-0c1c0b7d8e11", '16"', 6_500_000, true),
        variant("7f1c2b9e-6a57-4f0e-9a43-0c1c0b7d8e11", '24"', 8_500_000, false),
    ],
    price: { minKobo: 6_500_000, maxKobo: 8_500_000 },
    media: [],
    previewImageUrl: null,
    reviews: [],
};

const media = (id: string, kind: StyleMedia["kind"], label: string): StyleMedia => ({
    id,
    kind,
    label,
    url: `https://res.cloudinary.com/demo/${id}`,
    posterUrl: null,
    cardUrl: `https://res.cloudinary.com/demo/card/${id}`,
    width: 1080,
    height: 1920,
    durationSec: kind === "VIDEO" ? 18 : null,
});

/** The buy box with the sections the showroom puts around it. */
function Harness({ style = hairStyle, onMediaChange = () => {} }) {
    return (
        <ShopProvider shop={shop}>
            <MediaList media={style.media} activeIndex={0} onChoose={onMediaChange} />
            <StylePanel hairStyle={style} />
            <StyleDetails features={style.features} description={style.description} />
            <StyleReviews reviews={style.reviews} />
        </ShopProvider>
    );
}

beforeEach(() => {
    window.localStorage.clear();
    clearBag();
});

describe("StylePanel", () => {
    it("shows the price of the chosen length and marks sold-out lengths", async () => {
        const user = userEvent.setup();
        render(<Harness />);
        expect(screen.getAllByText("₦65,000")).not.toHaveLength(0);
        expect(screen.getByText("In stock")).toBeInTheDocument();

        await user.click(screen.getByRole("radio", { name: /^24" ?\(sold out\)$/ }));
        expect(screen.getAllByText("₦85,000")).not.toHaveLength(0);
        expect(screen.getByRole("button", { name: "Sold out" })).toBeDisabled();
        expect(screen.queryByRole("button", { name: "Add to bag" })).not.toBeInTheDocument();
        expect(screen.getByRole("link", { name: /Want it when it's back/ })).toHaveAttribute(
            "href",
            expect.stringContaining("https://wa.me/2348031234567?text="),
        );
    });

    it("adds the chosen version to the bag", async () => {
        const user = userEvent.setup();
        render(<Harness />);
        await user.click(screen.getByRole("button", { name: "Add to bag" }));
        expect(screen.getByRole("status")).toHaveTextContent("Added to your bag");
        expect(JSON.parse(window.localStorage.getItem("deski.bag")!)).toEqual([
            { variantId: hairStyle.variants[0]!.id, quantity: 1 },
        ]);
    });

    it("shows customers wearing the style, without linking back to it", () => {
        const { unmount } = render(<Harness />);
        expect(screen.queryByRole("region", { name: "Worn by our customers" })).toBeNull();
        unmount();

        const review = {
            id: "r1",
            name: "Ada",
            quote: "So soft and full!",
            style: { name: "Body Wave", slug: "body-wave" },
            media: [
                {
                    kind: "IMAGE" as const,
                    url: "https://res.cloudinary.com/demo/r.jpg",
                    posterUrl: null,
                    cardUrl: "https://res.cloudinary.com/demo/rc.jpg",
                    width: 1080,
                    height: 1350,
                },
            ],
        };
        render(<Harness style={{ ...hairStyle, reviews: [review] }} />);
        const looks = screen.getByRole("region", { name: "Worn by our customers" });
        expect(looks).toHaveTextContent("So soft and full!");
        expect(within(looks).queryByRole("link", { name: "Body Wave" })).toBeNull();
        expect(within(looks).getByRole("link", { name: "See all looks" })).toHaveAttribute(
            "href",
            "/reviews",
        );
    });

    it("lists the features and the owner's description", () => {
        render(<Harness />);
        expect(screen.getByText("HD lace")).toBeInTheDocument();
        expect(screen.getByText("Soft waves.")).toBeInTheDocument();
        expect(screen.getByRole("list", { name: "Shopping with us" })).toHaveTextContent(
            "Delivery1 to 3 days",
        );
    });

    it("lists the style's photos and videos by title and puts the chosen one on the stage", async () => {
        const user = userEvent.setup();
        const onMediaChange = vi.fn();
        const withMedia = {
            ...hairStyle,
            media: [media("m1", "VIDEO", "The hairline"), media("m2", "IMAGE", "")],
        };
        render(<Harness style={withMedia} onMediaChange={onMediaChange} />);
        const list = screen.getByRole("region", { name: "Explore this hair" });
        expect(
            within(list).getByRole("button", { name: "The hairline, video 0:18" }),
        ).toBeVisible();
        await user.click(within(list).getByRole("button", { name: "Photo 2, photo" }));
        expect(onMediaChange).toHaveBeenCalledWith(1);
    });
});
