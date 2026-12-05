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
        expect(screen.getByRole("link", { name: "Under ₦100k" })).toHaveAttribute(
            "href",
            "/styles?collection=under-100k",
        );
        expect(screen.getByRole("link", { name: "Bob" })).toHaveAttribute(
            "href",
            "/styles?category=bob",
        );
        expect(screen.getByRole("link", { name: "Questions" })).toHaveAttribute(
            "href",
            "/#questions",
        );
    });

    it("shows the shop's promises, and none when Settings has none", () => {
        const { rerender } = render(<ShopFooter shop={shop} />);
        expect(screen.queryByRole("list", { name: "Shopping with us" })).not.toBeInTheDocument();

        rerender(
            <ShopFooter
                shop={{
                    ...shop,
                    trustItems: [{ icon: "TRUCK", title: "Delivery", text: "1 to 3 days" }],
                }}
            />,
        );
        expect(screen.getByRole("list", { name: "Shopping with us" })).toHaveTextContent(
            "Delivery1 to 3 days",
        );
    });

    it("shows only the channels the owner filled in", () => {
        const { rerender } = render(<ShopFooter shop={shop} />);
        expect(screen.queryByRole("link", { name: "Instagram" })).not.toBeInTheDocument();
        expect(screen.queryByRole("link", { name: "Chat on WhatsApp" })).not.toBeInTheDocument();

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
