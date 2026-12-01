import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../app.js";
import { prisma } from "../../lib/prisma.js";
import { signedInOwner, type OwnerClient } from "../../test/helpers.js";

const app = createApp();
let owner: OwnerClient;

beforeEach(async () => {
    owner = await signedInOwner(app);
});

describe("key features and cost price", () => {
    it("stores features in order and cost price on the variant", async () => {
        const res = await owner
            .post("/admin/products", {
                name: "Lace Front",
                features: [" 100% Human Hair ", "13x6 HD Lace"],
                variants: [{ priceKobo: 12_999_00, costPriceKobo: 8_000_00 }],
            })
            .expect(201);
        expect(res.body.product.features).toEqual(["100% Human Hair", "13x6 HD Lace"]);
        expect(res.body.product.variants[0].costPriceKobo).toBe(8_000_00);

        const id = res.body.product.id;
        const updated = await owner
            .patch(`/admin/products/${id}`, { features: ["Heat Resistant"] })
            .expect(200);
        expect(updated.body.product.features).toEqual(["Heat Resistant"]);

        const variantId = res.body.product.variants[0].id;
        const cleared = await owner
            .patch(`/admin/products/${id}/variants/${variantId}`, { costPriceKobo: null })
            .expect(200);
        expect(cleared.body.variant.costPriceKobo).toBeNull();
    });

    it("allows a cost above the price (clearance) but not zero", async () => {
        await owner
            .post("/admin/products", {
                name: "Clearance",
                variants: [{ priceKobo: 500, costPriceKobo: 900 }],
            })
            .expect(201);
        const zero = await owner
            .post("/admin/products", {
                name: "Free",
                variants: [{ priceKobo: 500, costPriceKobo: 0 }],
            })
            .expect(400);
        expect(zero.body.error.fields).toHaveProperty("variants.0.costPriceKobo");
    });

    it("rejects too many, duplicate, blank or long features", async () => {
        const post = (features: unknown) =>
            owner.post("/admin/products", {
                name: "Bob",
                features,
                variants: [{ priceKobo: 100 }],
            });
        await post(Array.from({ length: 11 }, (_, i) => `Feature ${i}`)).expect(400);
        await post(["Soft", "soft"]).expect(400);
        await post([" "]).expect(400);
        await post(["x".repeat(81)]).expect(400);
        await post("Soft").expect(400);
    });

    it("enforces limits in the database itself", async () => {
        const res = await owner
            .post("/admin/products", { name: "Bob", variants: [{ priceKobo: 100 }] })
            .expect(201);
        const { id, variants } = res.body.product;
        await expect(
            prisma.product.update({
                where: { id },
                data: { features: Array.from({ length: 11 }, (_, i) => `f${i}`) },
            }),
        ).rejects.toThrow(/Product_features_at_most_10/);
        await expect(
            prisma.productVariant.update({
                where: { id: variants[0].id },
                data: { costPriceKobo: 0 },
            }),
        ).rejects.toThrow(/ProductVariant_costPriceKobo_positive/);
    });
});
