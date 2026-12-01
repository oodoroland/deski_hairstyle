import { describe, expect, it } from "vitest";
import { firstStepWithError, stepsWithErrors } from "./product-form-steps";

describe("product form steps", () => {
    it("maps field errors to the step that holds the field", () => {
        expect([...stepsWithErrors({ openingStock: "x", name: "y", options: "z" })].sort()).toEqual(
            ["details", "pricing", "versions"],
        );
        expect(firstStepWithError({ options: "x", price: "y" })).toBe("versions");
        expect(firstStepWithError({ price: "x", tags: "y" })).toBe("details");
        expect(firstStepWithError({ "variants.3.price": "x" })).toBe("pricing");
    });

    it("ignores form-level and publish errors, and empty messages", () => {
        expect(
            firstStepWithError({ form: "Server error", publishAt: "Past", name: undefined }),
        ).toBeNull();
    });
});
