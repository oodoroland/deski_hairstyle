import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api-error";
import { variantFormSchema } from "./catalogue-schemas";
import { apiErrors, zodErrors } from "./form-errors";

describe("form errors", () => {
    it("maps API field paths onto form fields", () => {
        const error = new ApiError(400, "VALIDATION_FAILED", "The request is invalid.", {
            priceKobo: "Price is too high.",
            "options.1.value": "Required.",
            categoryId: "Category not found.",
            "variants.2.compareAtPriceKobo": "Must be higher.",
            defaultIndex: "Choose one.",
        });
        expect(apiErrors(error)).toEqual({
            price: "Price is too high.",
            options: "Required.",
            categoryId: "Category not found.",
            "variants.2.compareAtPrice": "Must be higher.",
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
            compareAtPrice: "30000",
            costPrice: "18,000",
            sku: " ",
            openingStock: "4",
            options: [
                { name: "Length", value: "16" },
                { name: "", value: "" },
            ],
        });
        expect(ok.success && ok.data).toEqual({
            price: 2_500_050,
            compareAtPrice: 3_000_000,
            costPrice: 1_800_000,
            sku: "",
            openingStock: 4,
            options: [{ name: "Length", value: "16" }],
        });

        const bad = variantFormSchema.safeParse({
            price: "free",
            compareAtPrice: "",
            costPrice: "0",
            sku: "",
            openingStock: "-1",
            options: [{ name: "Length", value: "" }],
        });
        expect(bad.success ? {} : zodErrors(bad.error)).toEqual({
            price: "Enter a price like 25000 or 25000.50.",
            costPrice: "Enter a price like 25000 or 25000.50.",
            openingStock: "Enter a whole number from 0 to 10000.",
            options: "Each option needs a name and a value.",
        });
    });

    it("requires the compare-at price to be above the price", () => {
        const result = variantFormSchema.safeParse({
            price: "300",
            compareAtPrice: "300",
            costPrice: "",
            sku: "",
            openingStock: "",
            options: [],
        });
        expect(result.success ? {} : zodErrors(result.error)).toEqual({
            compareAtPrice: "Compare-at price must be higher than the price.",
        });
        expect(
            apiErrors(
                new ApiError(400, "VALIDATION_FAILED", "Invalid.", {
                    compareAtPriceKobo: "Compare-at price must be higher than the price.",
                    costPriceKobo: "Must be greater than zero.",
                    "features.2": "At most 80 characters.",
                }),
            ),
        ).toEqual({
            compareAtPrice: "Compare-at price must be higher than the price.",
            costPrice: "Must be greater than zero.",
            features: "At most 80 characters.",
        });
    });
});
