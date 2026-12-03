import { describe, expect, it } from "vitest";
import { formatNaira, koboToInput, parseNairaToKobo } from "./money";

describe("money", () => {
    it("formats kobo as naira", () => {
        expect(formatNaira(2_500_000)).toBe("₦25,000");
        expect(formatNaira(2_500_050)).toBe("₦25,000.50");
        expect(formatNaira(5)).toBe("₦0.05");
    });

    it("parses what people type", () => {
        expect(parseNairaToKobo("25,000")).toBe(2_500_000);
        expect(parseNairaToKobo(" ₦1,500.5 ")).toBe(150_050);
        expect(parseNairaToKobo("0.07")).toBe(7);
        expect(parseNairaToKobo("19.99")).toBe(1_999);
    });

    it("rejects anything that is not a plain amount", () => {
        for (const input of ["", "abc", "1.234", "-5", "1e5", "1.2.3", "10000000000"]) {
            expect(parseNairaToKobo(input)).toBeNull();
        }
    });

    it("round-trips through the edit input", () => {
        for (const kobo of [100, 2_500_050, 7, 1_999]) {
            expect(parseNairaToKobo(koboToInput(kobo))).toBe(kobo);
        }
    });
});
