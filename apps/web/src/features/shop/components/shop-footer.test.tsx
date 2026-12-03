import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Shop } from "../shop-schemas";
import { ShopFooter } from "./shop-footer";

const shop: Shop = {
    name: "Deski Hairstyle",
    tagline: "Hair for every day",
    whatsappPhone: null,
    contactPhone: "",
    instagramHandle: "",
    tiktokHandle: "",
    logoUrl: null,
    trustItems: [],
    categories: [{ name: "Bob", slug: "bob", imageUrl: null }],
    looks: [],
    styleCount: 7,
};

describe("ShopFooter", () => {
    it("links to the shop's lists and categories", () => {
        render(<ShopFooter shop={shop} />);
        expect(screen.getByRole("link", { name: "All styles" })).toHaveAttribute("href", "/styles");
        expect(screen.getByRole("link", { name: "Ready to ship" })).toHaveAttribute(
            "href",
            "/styles?collection=in-stock",
        );
        expect(screen.getByRole("link", { name: "Bob" })).toHaveAttribute(
            "href",
            "/styles?category=bob",
        );
    });

    it("shows only the channels the owner filled in", () => {
        const { rerender } = render(<ShopFooter shop={shop} />);
        expect(screen.queryByRole("link", { name: "Instagram" })).not.toBeInTheDocument();
        expect(screen.queryByRole("heading", { name: "Talk to us" })).not.toBeInTheDocument();

        rerender(
            <ShopFooter
                shop={{
                    ...shop,
                    whatsappPhone: "+2348031234567",
                    contactPhone: "0803 123 4567",
                    instagramHandle: "deski.hair",
                }}
            />,
        );
        expect(screen.getByRole("link", { name: "Instagram" })).toHaveAttribute(
            "href",
            "https://www.instagram.com/deski.hair",
        );
        expect(screen.queryByRole("link", { name: "TikTok" })).not.toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Chat on WhatsApp" })).toHaveAttribute(
            "href",
            expect.stringContaining("https://wa.me/2348031234567"),
        );
        expect(screen.getByRole("link", { name: "0803 123 4567" })).toHaveAttribute(
            "href",
            "tel:08031234567",
        );
    });
});
