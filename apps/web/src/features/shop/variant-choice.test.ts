import { describe, expect, it } from "vitest";
import type { StyleVariant } from "./shop-schemas";
import { initialVariant, variantFor } from "./variant-choice";

function variant(id: string, length: string, texture: string, inStock = true): StyleVariant {
    return {
        id,
        options: [
            { name: "Length", value: length },
            { name: "Texture", value: texture },
        ],
        priceKobo: 1,
        compareAtPriceKobo: null,
        isDefault: false,
        inStock,
    };
}

const variants = [
    variant("a", "16", "Wavy", false),
    variant("b", "20", "Wavy"),
    variant("c", "20", "Straight"),
    variant("d", "24", "Straight", false),
];

describe("initialVariant", () => {
    it("prefers the default, but not when it is sold out", () => {
        expect(initialVariant([{ ...variants[0]!, isDefault: true }, variants[1]!])?.id).toBe("b");
        expect(initialVariant([variants[0]!, { ...variants[2]!, isDefault: true }])?.id).toBe("c");
    });

    it("shows a sold-out product rather than nothing", () => {
        expect(initialVariant([variants[0]!])?.id).toBe("a");
        expect(initialVariant([])).toBeNull();
    });
});

describe("variantFor", () => {
    it("keeps the other choices when that version exists", () => {
        expect(variantFor(variants, variants[2]!, "Length", "24")?.id).toBe("d");
    });

    it("moves to the closest version when the combination does not exist", () => {
        // 24 Wavy does not exist: 24 Straight is the only 24.
        expect(variantFor(variants, variants[1]!, "Length", "24")?.id).toBe("d");
        // Wavy from 24 Straight: 20 Wavy is in stock, 16 Wavy is not.
        expect(variantFor(variants, variants[3]!, "Texture", "Wavy")?.id).toBe("b");
    });
});
