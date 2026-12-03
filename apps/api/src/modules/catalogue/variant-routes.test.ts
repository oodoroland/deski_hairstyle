import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "../../lib/prisma.js";
import { createApp } from "../../app.js";
import { signedInOwner, type OwnerClient } from "../../test/helpers.js";

const app = createApp();
let owner: OwnerClient;
let productId: string;
let defaultId: string;

const length = (value: string) => [{ name: "Length", value }];

beforeEach(async () => {
    owner = await signedInOwner(app);
    const res = await owner
        .post("/admin/products", {
            name: "Bob",
            variants: [{ options: length("12"), priceKobo: 100 }],
        })
        .expect(201);
    productId = res.body.product.id;
    defaultId = res.body.product.variants[0].id;
});

function addVariant(body: object) {
    return owner.post(`/admin/products/${productId}/variants`, body);
}

function updateVariant(variantId: string, body: object) {
    return owner.patch(`/admin/products/${productId}/variants/${variantId}`, body);
}

describe("variants", () => {
    it("adds a non-default variant", async () => {
        const res = await addVariant({ options: length("16"), priceKobo: 200 }).expect(201);
        expect(res.body.variant).toMatchObject({
            isDefault: false,
            isActive: true,
            sku: expect.stringMatching(/^B-\d{4}$/),
            compareAtPriceKobo: null,
        });
    });

    it("rejects options another variant already has, ignoring case", async () => {
        await addVariant({ options: length("16"), priceKobo: 200 }).expect(201);
        const again = await addVariant({ options: length("16"), priceKobo: 200 }).expect(409);
        expect(again.body.error.message).toMatch(/already has these options/);
        await addVariant({ options: [{ name: "length", value: "12" }], priceKobo: 200 }).expect(
            409,
        );
        await updateVariant(defaultId, { options: length("16") }).expect(409);
    });

    it("requires exactly the product's options", async () => {
        const extra = await addVariant({
            options: [...length("16"), { name: "Colour", value: "Black" }],
            priceKobo: 200,
        }).expect(400);
        expect(extra.body.error.fields.options).toMatch(/Length/);
        await addVariant({ options: [], priceKobo: 200 }).expect(400);
    });

    it("keeps the product's options in step with its variants", async () => {
        const added = await addVariant({
            options: [{ name: "length", value: "16" }],
            priceKobo: 200,
        });
        expect(added.body.variant.options).toEqual(length("16")); // product's spelling of the name
        await updateVariant(defaultId, { options: length("20") }).expect(200);

        const product = await owner.get(`/admin/products/${productId}`).expect(200);
        // 12 is no longer used by any variant, so it is gone; new values join at the end.
        expect(product.body.product.options).toEqual([{ name: "Length", values: ["16", "20"] }]);
    });

    it("adds an option to every variant, turning a single version into versions", async () => {
        const single = await owner
            .post("/admin/products", { name: "Pixie", variants: [{ priceKobo: 100 }] })
            .expect(201);
        const id = single.body.product.id;
        const blocked = await owner
            .post(`/admin/products/${id}/variants`, { priceKobo: 100 })
            .expect(409);
        expect(blocked.body.error.message).toMatch(/Add an option/);

        const res = await owner
            .post(`/admin/products/${id}/options`, { name: "Colour", value: "Black" })
            .expect(201);
        expect(res.body.product.options).toEqual([{ name: "Colour", values: ["Black"] }]);
        expect(res.body.product.variants[0].options).toEqual([{ name: "Colour", value: "Black" }]);
        await owner
            .post(`/admin/products/${id}/variants`, {
                options: [{ name: "Colour", value: "Brown" }],
                priceKobo: 100,
            })
            .expect(201);

        await owner
            .post(`/admin/products/${id}/options`, { name: "colour", value: "Red" })
            .expect(400);
    });

    it("switches the default variant", async () => {
        const other = await addVariant({ options: length("16"), priceKobo: 200 }).expect(201);
        await updateVariant(other.body.variant.id, { isDefault: true }).expect(200);

        const product = await owner.get(`/admin/products/${productId}`).expect(200);
        const defaults = product.body.product.variants.filter(
            (v: { isDefault: boolean }) => v.isDefault,
        );
        expect(defaults.map((v: { id: string }) => v.id)).toEqual([other.body.variant.id]);
    });

    it("keeps the default active and only promotes active variants", async () => {
        const deactivateDefault = await updateVariant(defaultId, { isActive: false }).expect(409);
        expect(deactivateDefault.body.error.message).toMatch(/another default/);

        const other = await addVariant({ options: length("16"), priceKobo: 200 }).expect(201);
        const otherId = other.body.variant.id;
        await updateVariant(otherId, { isActive: false }).expect(200);
        await updateVariant(otherId, { isDefault: true }).expect(409);
        await updateVariant(otherId, { isActive: true, isDefault: true }).expect(200);
    });

    it("does not accept un-setting the default directly", async () => {
        await updateVariant(defaultId, { isDefault: false }).expect(400);
    });

    it("leaves exactly one default when two switches race", async () => {
        const a = await addVariant({ options: length("16"), priceKobo: 200 }).expect(201);
        const b = await addVariant({ options: length("20"), priceKobo: 300 }).expect(201);
        await Promise.all([
            updateVariant(a.body.variant.id, { isDefault: true }).expect(200),
            updateVariant(b.body.variant.id, { isDefault: true }).expect(200),
        ]);
        const count = await prisma.productVariant.count({ where: { productId, isDefault: true } });
        expect(count).toBe(1);
    });

    it("enforces one default per product in the database itself", async () => {
        await expect(
            prisma.productVariant.create({
                data: {
                    productId,
                    sku: "DB-1",
                    priceKobo: 100,
                    options: length("30"),
                    isDefault: true,
                },
            }),
        ).rejects.toThrow(/ProductVariant_one_default_per_product/);
        await expect(
            prisma.productVariant.create({
                data: { productId, sku: "DB-2", priceKobo: 0, options: length("31") },
            }),
        ).rejects.toThrow(/ProductVariant_priceKobo_positive/);
    });

    it("returns 404 for a variant of another product or an unknown product", async () => {
        const other = await owner
            .post("/admin/products", { name: "Pixie", variants: [{ priceKobo: 100 }] })
            .expect(201);
        const foreignVariant = other.body.product.variants[0].id;
        await updateVariant(foreignVariant, { priceKobo: 5 }).expect(404);
        await owner
            .post("/admin/products/00000000-0000-4000-8000-000000000000/variants", { priceKobo: 1 })
            .expect(404);
    });

    it("rejects a duplicate SKU on update", async () => {
        await addVariant({ sku: "BOB-16", options: length("16"), priceKobo: 200 }).expect(201);
        const res = await updateVariant(defaultId, { sku: "bob-16" }).expect(409);
        expect(res.body.error.message).toMatch(/SKU/);
    });

    it("keeps the old price above the price, checking the pair as stored", async () => {
        const added = await addVariant({
            options: length("16"),
            priceKobo: 200,
            compareAtPriceKobo: 250,
        }).expect(201);
        const id = added.body.variant.id;
        expect(added.body.variant.compareAtPriceKobo).toBe(250);

        const raise = await updateVariant(id, { priceKobo: 250 }).expect(400);
        expect(raise.body.error.fields).toEqual({
            compareAtPriceKobo: "Compare-at price must be higher than the price.",
        });
        await updateVariant(id, { priceKobo: 240 }).expect(200);
        await updateVariant(id, { compareAtPriceKobo: 100 }).expect(400);
        await updateVariant(id, { compareAtPriceKobo: null, priceKobo: 900 }).expect(200);

        await expect(
            prisma.productVariant.update({
                where: { id },
                data: { compareAtPriceKobo: 900 },
            }),
        ).rejects.toThrow(/ProductVariant_compareAtPrice_above_price/);
    });

    it("rejects an old price at or below the price on create", async () => {
        const res = await addVariant({
            options: length("16"),
            priceKobo: 200,
            compareAtPriceKobo: 200,
        }).expect(400);
        expect(res.body.error.fields).toHaveProperty("compareAtPriceKobo");
    });

    it("never clears a SKU on update", async () => {
        await updateVariant(defaultId, { sku: "" }).expect(400);
        await updateVariant(defaultId, { sku: null }).expect(400);
    });
});
