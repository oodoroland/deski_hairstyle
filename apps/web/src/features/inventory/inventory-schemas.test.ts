import { describe, expect, it } from "vitest";
import { parseQuantity } from "./inventory-schemas";

describe("parseQuantity", () => {
    it("accepts whole numbers within range", () => {
        expect(parseQuantity(" 12 ")).toBe(12);
        expect(parseQuantity("10000")).toBe(10_000);
        expect(parseQuantity("0", { allowZero: true })).toBe(0);
    });

    it("rejects anything else", () => {
        for (const input of ["", "0", "-1", "1.5", "1e3", "10001", "ten"]) {
            expect(parseQuantity(input)).toBeNull();
        }
    });
});
