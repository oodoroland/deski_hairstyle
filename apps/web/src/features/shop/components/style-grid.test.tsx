import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ShopProvider } from "../shop-context";
import type { Shop, StyleCard } from "../shop-schemas";
import { StyleGrid } from "./style-grid";

const shop: Shop = {
    name: "Deski Hairstyle",
    tagline: "",
    whatsappPhone: null,
    contactPhone: "",
    instagramHandle: "",
    tiktokHandle: "",
    logoUrl: null,
    trustItems: [],
    categories: [{ name: "Bob", slug: "bob" }],
    styleCount: 7,
};

const card = (slug: string, name: string, extra: Partial<StyleCard> = {}): StyleCard => ({
    slug,
    name,
    price: { minKobo: 8_500_000, maxKobo: 8_500_000 },
    inStock: true,
    hasVideo: false,
    imageUrl: `https://res.cloudinary.com/demo/${slug}.jpg`,
    ...extra,
});

function renderGrid(props: Parameters<typeof StyleGrid>[0]) {
    return render(
        <ShopProvider shop={shop}>
            <StyleGrid {...props} />
        </ShopProvider>,
    );
}

describe("StyleGrid", () => {
    it("lists every style, each opening its page within the same list", () => {
        renderGrid({
            filter: { kind: "category", slug: "bob" },
            styles: [card("short-bob", "Short Bob"), card("pixie", "Pixie", { inStock: false })],
        });
        const results = screen.getByRole("region", { name: /Bob/ });
        expect(results).toHaveTextContent("2 styles");
        expect(within(results).getByRole("link", { name: /Short Bob/ })).toHaveAttribute(
            "href",
            "/styles/short-bob?category=bob",
        );
        expect(within(results).getByRole("link", { name: /Pixie/ })).toHaveTextContent("Sold out");
    });

    it("marks the chosen filter and gives each filter its own address", () => {
        renderGrid({ filter: { kind: "collection", key: "in-stock" }, styles: [] });
        const filters = screen.getByRole("navigation", { name: "Explore styles" });
        expect(within(filters).getByRole("link", { name: /Ready to ship/ })).toHaveAttribute(
            "aria-current",
            "true",
        );
        expect(within(filters).getByRole("link", { name: /All styles/ })).toHaveAttribute(
            "href",
            "/styles",
        );
        expect(within(filters).getByRole("link", { name: /All styles/ })).toHaveTextContent("(7)");
    });

    it("offers every style when a list is empty", () => {
        renderGrid({ filter: { kind: "collection", key: "under-100k" }, styles: [] });
        expect(screen.getByText("No styles here yet.")).toBeVisible();
        expect(screen.getByRole("link", { name: "See all styles" })).toHaveAttribute(
            "href",
            "/styles",
        );
    });
});
