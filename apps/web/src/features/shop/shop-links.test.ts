import { describe, expect, it } from "vitest";
import { headerLinks } from "./shop-links";

describe("headerLinks", () => {
    it("shows home, every style, the first three categories and new arrivals", () => {
        const categories = ["Bob", "Body wave", "Curly", "Straight"].map((name) => ({
            name,
            slug: name.toLowerCase().replace(" ", "-"),
            imageUrl: null,
        }));
        expect(headerLinks({ categories }).map((link) => link.href)).toEqual([
            "/",
            "/styles",
            "/styles?category=bob",
            "/styles?category=body-wave",
            "/styles?category=curly",
            "/styles?collection=new-arrivals",
        ]);
    });

    it("shows best sellers while the shop has no categories", () => {
        expect(headerLinks({ categories: [] }).map((link) => link.label)).toEqual([
            "Home",
            "All styles",
            "Best sellers",
            "New arrivals",
        ]);
    });
});
