import { describe, expect, it } from "vitest";
import { pageItems } from "./pagination";

describe("pageItems", () => {
    it("shows every page for short ranges", () => {
        expect(pageItems(1, 5)).toEqual([1, 2, 3, 4, 5]);
    });

    it("keeps first, last and a window around the current page", () => {
        expect(pageItems(1, 50)).toEqual([1, 2, "gap", 50]);
        expect(pageItems(6, 50)).toEqual([1, "gap", 5, 6, 7, "gap", 50]);
        expect(pageItems(50, 50)).toEqual([1, "gap", 49, 50]);
        expect(pageItems(3, 50)).toEqual([1, 2, 3, 4, "gap", 50]);
    });
});
