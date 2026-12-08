import { fireEvent, render, screen, within } from "@testing-library/react";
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
    categories: [{ name: "Bob", slug: "bob", imageUrl: null }],
    looks: [],
    styleCount: 7,
};

const card = (slug: string, name: string, extra: Partial<StyleCard> = {}): StyleCard => ({
    slug,
    name,
    price: { minKobo: 8_500_000, maxKobo: 8_500_000 },
    compareAtKobo: null,
    inStock: true,
    hasVideo: false,
    lengths: [],
    isNew: false,
    imageUrl: `https://res.cloudinary.com/demo/${slug}.jpg`,
    ...extra,
});

function renderGrid(props: Parameters<typeof StyleGrid>[0], withShop: Shop = shop) {
    return render(
        <ShopProvider shop={withShop}>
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

    it("shows a card's lengths and new styles, one badge at a time", () => {
        renderGrid({
            filter: { kind: "all" },
            styles: [
                card("short-bob", "Short Bob", { lengths: ['10"', '14"'], isNew: true }),
                card("pixie", "Pixie", { inStock: false, isNew: true }),
            ],
        });
        const bob = screen.getByRole("link", { name: /Short Bob/ });
        expect(bob).toHaveTextContent("New");
        expect(bob).toHaveTextContent("10 to 14 inches");
        const pixie = screen.getByRole("link", { name: /Pixie/ });
        expect(pixie).toHaveTextContent("Sold out");
        expect(pixie).not.toHaveTextContent("New");
    });

    it("saves a style from its card without opening it", () => {
        renderGrid({ filter: { kind: "all" }, styles: [card("short-bob", "Short Bob")] });
        const heart = screen.getByRole("button", { name: "Save Short Bob" });
        expect(heart.closest("a")).toBeNull();
        fireEvent.click(heart);
        expect(screen.getByRole("button", { name: "Remove Short Bob from saved" })).toHaveAttribute(
            "aria-pressed",
            "true",
        );
    });

    it("marks the chosen filter and gives each filter its own address", () => {
        renderGrid({ filter: { kind: "collection", key: "under-100k" }, styles: [] });
        const filters = screen.getByRole("navigation", { name: "Explore styles" });
        expect(within(filters).getByRole("link", { name: /Under ₦100k/ })).toHaveAttribute(
            "aria-current",
            "true",
        );
        expect(within(filters).getByRole("link", { name: /All styles/ })).toHaveAttribute(
            "href",
            "/styles",
        );
        expect(within(filters).getByRole("link", { name: /All styles/ })).toHaveTextContent("(7)");
    });

    it("offers only the looks that have styles, by their shop names", () => {
        renderGrid(
            { filter: { kind: "look", slug: "glueless" }, styles: [] },
            { ...shop, looks: [{ slug: "glueless", imageUrl: null }] },
        );
        const filters = screen.getByRole("navigation", { name: "Explore styles" });
        const glueless = within(filters).getByRole("link", { name: /Easy to Wear \(Glueless\)/ });
        expect(glueless).toHaveAttribute("href", "/styles?look=glueless");
        expect(glueless).toHaveAttribute("aria-current", "true");
        expect(within(filters).queryByRole("link", { name: /Everyday Wear/ })).toBeNull();
        expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(
            "Easy to Wear (Glueless)",
        );
    });

    it("marks a style on sale with its old price, and one with a video", () => {
        renderGrid({
            filter: { kind: "all" },
            styles: [
                card("sale-bob", "Sale Bob", {
                    price: { minKobo: 6_800_000, maxKobo: 9_000_000 },
                    compareAtKobo: 8_500_000,
                    hasVideo: true,
                }),
            ],
        });
        const link = screen.getByRole("link", { name: /Sale Bob/ });
        expect(link).toHaveTextContent("20% off");
        expect(link).toHaveTextContent("From ₦68,000Was ₦85,000");
        expect(link).toHaveTextContent("Watch video");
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
