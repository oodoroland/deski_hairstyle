import { describe, expect, it } from "vitest";
import {
    combinationKey,
    combinations,
    optionGroups,
    optionsError,
    splitShared,
    versionLabel,
} from "./variant-combinations";

const draft = (name: string, values: string[]) => ({ id: name, name, values });

describe("variant combinations", () => {
    it("uses options that have a name and values", () => {
        expect(
            optionGroups([draft(" Length ", ['16"']), draft("", []), draft("Colour", [])]),
        ).toEqual([{ name: "Length", values: ['16"'] }]);
    });

    it("explains what is missing", () => {
        expect(optionsError([draft("Colour", [])])).toMatch(/name and at least one value/);
        expect(optionsError([draft("", ["Red"])])).toMatch(/name and at least one value/);
        expect(optionsError([draft("Length", ["1"]), draft("length", ["2"])])).toMatch(/once/);
        expect(optionsError([])).toMatch(/One version/);
        expect(optionsError([draft("Length", ['16"'])])).toBeNull();
    });

    it("makes every combination, or one empty combination when nothing is chosen", () => {
        expect(combinations([])).toEqual([[]]);
        const all = combinations([
            { name: "Length", values: ['16"', '18"'] },
            { name: "Texture", values: ["Straight", "Curly"] },
        ]);
        expect(all.map((options) => options.map((o) => o.value).join(" "))).toEqual([
            '16" Straight',
            '16" Curly',
            '18" Straight',
            '18" Curly',
        ]);
    });

    it("separates options shared by every version from those that vary", () => {
        const groups = [
            { name: "Length", values: ['16"', '18"'] },
            { name: "Colour", values: ["Red"] },
        ];
        const { shared, varying } = splitShared(groups);
        expect(shared.map((g) => g.name)).toEqual(["Colour"]);
        const options = [
            { name: "Length", value: '16"' },
            { name: "Colour", value: "Red" },
        ];
        expect(
            versionLabel(
                options,
                varying.map((g) => g.name),
            ),
        ).toBe('16"');
        expect(versionLabel(options, [])).toBe("Standard");
    });

    it("keys combinations case-insensitively", () => {
        expect(combinationKey([{ name: "Colour", value: "Black" }])).toBe(
            combinationKey([{ name: "colour", value: "BLACK" }]),
        );
    });
});
