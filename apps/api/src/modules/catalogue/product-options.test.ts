import { describe, expect, it } from "vitest";
import { alignOptions, definitionsFrom, nextDefinitions } from "./product-options.js";

const v = (length: string, texture: string) => [
    { name: "Length", value: length },
    { name: "Texture", value: texture },
];

describe("product options", () => {
    it("derives a new product's options in first-seen order", () => {
        expect(
            definitionsFrom([v("16", "Straight"), v("16", "Curly"), v("20", "Straight")]),
        ).toEqual([
            { name: "Length", values: ["16", "20"] },
            { name: "Texture", values: ["Straight", "Curly"] },
        ]);
        expect(definitionsFrom([[]])).toEqual([]);
    });

    it("aligns a variant to the product's option order and spelling", () => {
        const defs = [
            { name: "Length", values: ["16"] },
            { name: "Texture", values: ["Straight"] },
        ];
        expect(
            alignOptions(defs, [
                { name: "texture", value: "STRAIGHT" },
                { name: "length", value: "18" },
            ]),
        ).toEqual(v("18", "Straight"));
        expect(alignOptions(defs, [{ name: "Length", value: "16" }])).toBeNull();
        expect(
            alignOptions(defs, [...v("16", "Straight"), { name: "Colour", value: "Red" }]),
        ).toBeNull();
        expect(alignOptions([], [])).toEqual([]);
    });

    it("keeps order, drops unused values and appends new ones", () => {
        const current = [
            { name: "Length", values: ["16", "20", "22"] },
            { name: "Texture", values: ["Straight"] },
        ];
        expect(
            nextDefinitions(current, [v("22", "Straight"), v("14", "Wavy"), v("16", "Straight")]),
        ).toEqual([
            { name: "Length", values: ["16", "22", "14"] },
            { name: "Texture", values: ["Straight", "Wavy"] },
        ]);
    });
});
