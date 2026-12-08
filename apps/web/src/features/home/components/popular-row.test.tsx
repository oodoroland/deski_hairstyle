import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import type { StyleCard } from "@/features/shop/shop-schemas";
import { PopularRow } from "./popular-row";

const card = (slug: string, name: string): StyleCard => ({
    slug,
    name,
    price: { minKobo: 8_500_000, maxKobo: 8_500_000 },
    compareAtKobo: null,
    inStock: true,
    hasVideo: false,
    lengths: [],
    isNew: false,
    imageUrl: null,
});

beforeEach(() => {
    window.localStorage.clear();
});

describe("PopularRow", () => {
    it("shows one list at a time, each card and View all keeping that list", () => {
        render(
            <PopularRow
                tabs={[
                    { key: "new-arrivals", label: "New arrivals", styles: [card("bob", "Bob")] },
                    { key: "best-sellers", label: "Best sellers", styles: [card("wave", "Wave")] },
                ]}
            />,
        );
        expect(screen.getByRole("link", { name: /Bob/ })).toHaveAttribute(
            "href",
            "/styles/bob?collection=new-arrivals",
        );

        fireEvent.click(screen.getByRole("button", { name: "Best sellers" }));
        expect(screen.getByRole("button", { name: "Best sellers" })).toHaveAttribute(
            "aria-pressed",
            "true",
        );
        const list = screen.getByRole("list", { name: "Best sellers" });
        expect(within(list).getByRole("link", { name: /Wave/ })).toHaveAttribute(
            "href",
            "/styles/wave?collection=best-sellers",
        );
        expect(screen.queryByRole("link", { name: /Bob/ })).toBeNull();
        expect(screen.getByRole("link", { name: /View all/ })).toHaveAttribute(
            "href",
            "/styles?collection=best-sellers",
        );
    });

    it("saves a style from its card without opening it", () => {
        render(
            <PopularRow
                tabs={[
                    { key: "new-arrivals", label: "New arrivals", styles: [card("bob", "Bob")] },
                ]}
            />,
        );
        fireEvent.click(screen.getByRole("button", { name: "Save Bob" }));
        expect(screen.getByRole("button", { name: "Remove Bob from saved" })).toHaveAttribute(
            "aria-pressed",
            "true",
        );
        expect(JSON.parse(window.localStorage.getItem("deski.saved")!)).toEqual([
            { slug: "bob", name: "Bob", imageUrl: null },
        ]);
    });
});
