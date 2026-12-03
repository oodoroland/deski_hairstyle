import { describe, expect, it } from "vitest";
import { isGenuineUpload, signParams } from "./cloudinary.js";

const SECRET = "test-secret-not-real";

describe("cloudinary signing", () => {
    // Example from Cloudinary's signature documentation.
    it("matches Cloudinary's documented algorithm", () => {
        expect(
            signParams(
                {
                    eager: "w_400,h_300,c_pad|w_260,h_200,c_crop",
                    public_id: "sample_image",
                    timestamp: 1315060510,
                },
                "abcd",
            ),
        ).toBe("bfd09f95f331f558cbd1320e67aa8d488770583e");
    });

    it("sorts parameters and leaves out empty ones", () => {
        expect(signParams({ b: 2, a: 1, c: "" }, SECRET)).toBe(signParams({ a: 1, b: 2 }, SECRET));
    });

    it("accepts only upload results signed with our secret", () => {
        const signature = signParams(
            { public_id: "deski/brand/logo", version: 1712345678 },
            SECRET,
        );
        expect(
            isGenuineUpload(
                { publicId: "deski/brand/logo", version: 1712345678, signature },
                SECRET,
            ),
        ).toBe(true);
        expect(
            isGenuineUpload(
                { publicId: "deski/brand/other", version: 1712345678, signature },
                SECRET,
            ),
        ).toBe(false);
        expect(
            isGenuineUpload({ publicId: "deski/brand/logo", version: 1, signature }, SECRET),
        ).toBe(false);
        expect(
            isGenuineUpload(
                { publicId: "deski/brand/logo", version: 1712345678, signature: "short" },
                SECRET,
            ),
        ).toBe(false);
    });
});
