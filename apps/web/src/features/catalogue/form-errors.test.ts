import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api-error";
import { variantFormSchema } from "./catalogue-schemas";
import { apiErrors, zodErrors } from "./form-errors";

describe("form errors", () => {
    it("maps API field paths onto form fields", () => {
        const error = new ApiError(400, "VALIDATION_FAILED", "The request is invalid.", {
            "variant.priceKobo": "Price is too high.",
            "options.1.value": "Required.",
            categoryId: "Category not found.",
        });
        expect(apiErrors(error)).toEqual({
            price: "Price is too high.",
            options: "Required.",
            categoryId: "Category not found.",
        });
    });

    it("puts non-field failures under form", () => {
        expect(apiErrors(new ApiError(409, "CONFLICT", "This SKU is already in use."))).toEqual({
            form: "This SKU is already in use.",
        });
        expect(apiErrors(new Error("boom")).form).toMatch(/went wrong/);
    });

    it("validates the variant form and builds kobo", () => {
        const ok = variantFormSchema.safeParse({
            price: "25,000.50",
            oldPrice: "30000",
            sku: " ",
            options: [
                { name: "Length", value: "16" },
                { name: "", value: "" },
            ],
        });
        expect(ok.success && ok.data).toEqual({
            price: 2_500_050,
            oldPrice: 3_000_000,
            sku: "",
            options: [{ name: "Length", value: "16" }],
        });

        const bad = variantFormSchema.safeParse({
            price: "free",
            oldPrice: "",
            sku: "",
            options: [{ name: "Length", value: "" }],
        });
        expect(bad.success ? {} : zodErrors(bad.error)).toEqual({
            price: "Enter a price like 25000 or 25000.50.",
            options: "Each option needs a name and a value.",
        });
    });

    it("requires the old price to be above the price", () => {
        const result = variantFormSchema.safeParse({
            price: "300",
            oldPrice: "300",
            sku: "",
            options: [],
        });
        expect(result.success ? {} : zodErrors(result.error)).toEqual({
            oldPrice: "Old price must be higher than the price.",
        });
        expect(
            apiErrors(
                new ApiError(400, "VALIDATION_FAILED", "Invalid.", {
                    compareAtPriceKobo: "Old price must be higher than the price.",
                }),
            ),
        ).toEqual({ oldPrice: "Old price must be higher than the price." });
    });
});
