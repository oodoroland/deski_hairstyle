import { describe, expect, it } from "vitest";
import { lengthLabel } from "./length-label";

describe("lengthLabel", () => {
    it.each([
        [[], null],
        [['16"'], "16 inches"],
        [['24"', '10"', "18 inch"], "10 to 24 inches"],
        [["12in", "14"], "12 to 14 inches"],
        [["Shoulder length"], "Shoulder length"],
        [["Short", '16"', "Long"], "3 lengths"],
    ])("%j reads %j", (lengths, label) => {
        expect(lengthLabel(lengths)).toBe(label);
    });
});
