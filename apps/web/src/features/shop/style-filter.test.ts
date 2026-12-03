import { describe, expect, it } from "vitest";
import { filterQuery, parseFilter, sameFilter, styleHref } from "./style-filter";

describe("style filter", () => {
    it("reads a collection or a category from the address", () => {
        expect(parseFilter(new URLSearchParams("collection=best-sellers"))).toEqual({
            kind: "collection",
            key: "best-sellers",
        });
        expect(parseFilter({ look: "glueless" })).toEqual({ kind: "look", slug: "glueless" });
        expect(parseFilter({ category: "body-wave" })).toEqual({
            kind: "category",
            slug: "body-wave",
        });
    });

    it("falls back to every style for anything unknown", () => {
        expect(parseFilter(new URLSearchParams("collection=cheap"))).toEqual({ kind: "all" });
        expect(parseFilter({ look: "bridal" })).toEqual({ kind: "all" });
        expect(parseFilter({ category: "Not A Slug" })).toEqual({ kind: "all" });
        expect(parseFilter({ category: ["bob", "wave"] })).toEqual({ kind: "all" });
        expect(parseFilter({})).toEqual({ kind: "all" });
    });

    it("keeps the list in a style's address, and round-trips", () => {
        const bob = { kind: "category", slug: "bob" } as const;
        expect(styleHref("short-bob", bob)).toBe("/styles/short-bob?category=bob");
        expect(styleHref("short-bob", { kind: "all" })).toBe("/styles/short-bob");
        expect(parseFilter(new URLSearchParams(filterQuery(bob)))).toEqual(bob);
        expect(sameFilter(bob, { kind: "category", slug: "bob" })).toBe(true);
        expect(sameFilter(bob, { kind: "all" })).toBe(false);
    });
});
