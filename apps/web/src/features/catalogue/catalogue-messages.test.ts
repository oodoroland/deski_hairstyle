import { describe, expect, it } from "vitest";
import { productCreated, variantUpdated } from "./catalogue-messages";

describe("toast messages", () => {
    it("says whether a new product was published, saved as a draft or scheduled", () => {
        expect(productCreated({ name: "Bob", status: "PUBLISHED", publishAt: null }).title).toBe(
            "Product published",
        );
        expect(productCreated({ name: "Bob", status: "DRAFT", publishAt: null }).title).toBe(
            "Draft saved",
        );
        const scheduled = productCreated({
            name: "Bob",
            status: "PUBLISHED",
            publishAt: "2030-01-15T09:30:00.000Z",
        });
        expect(scheduled.title).toBe("Product scheduled");
        expect(scheduled.description).toMatch(/2030/);
    });

    it("names the variant change", () => {
        const options = [{ name: "Length", value: '16"' }];
        expect(variantUpdated({ isDefault: true }, options)).toEqual({
            title: "Default variant changed",
            description: 'Length: 16"',
        });
        expect(variantUpdated({ isActive: false }, []).title).toBe("Variant deactivated");
        expect(variantUpdated({}, []).title).toBe("Variant saved");
    });
});
