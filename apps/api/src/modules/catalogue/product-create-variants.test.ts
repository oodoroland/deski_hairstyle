import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../app.js";
import { prisma } from "../../lib/prisma.js";
import { signedInOwner, type OwnerClient } from "../../test/helpers.js";

const app = createApp();
let owner: OwnerClient;

beforeEach(async () => {
    owner = await signedInOwner(app);
});

const length = (value: string) => [{ name: "Length", value }];
const createProduct = (body: object) => owner.post("/admin/products", body);

describe("creating a product with several variants", () => {
    it("creates them in order with their own SKUs and stock, and the chosen default", async () => {
        const res = await createProduct({
            name: "Bone Straight",
            variants: [
                { options: length("16"), priceKobo: 100, openingStock: 2 },
                { options: length("18"), priceKobo: 200, openingStock: 0 },
                { options: length("20"), priceKobo: 300, openingStock: 5 },
            ],
            defaultIndex: 1,
        }).expect(201);

        const variants = res.body.product.variants;
        expect(variants.map((v: { options: unknown }) => v.options)).toEqual([
            length("16"),
            length("18"),
            length("20"),
        ]);
        expect(variants.map((v: { onHand: number }) => v.onHand)).toEqual([2, 0, 5]);
        expect(variants.map((v: { isDefault: boolean }) => v.isDefault)).toEqual([
            false,
            true,
            false,
        ]);
        const skus = variants.map((v: { sku: string }) => v.sku);
        expect(new Set(skus).size).toBe(3);
        for (const sku of skus) expect(sku).toMatch(/^BS-\d{4}$/);
        // Opening stock is recorded as a movement for each variant that has some.
        expect(await prisma.inventoryMovement.count()).toBe(2);
    });

    it("records the options the product comes in, and needs the same options on every variant", async () => {
        const res = await createProduct({
            name: "Bob",
            variants: [
                { options: [...length("12"), { name: "Texture", value: "Curly" }], priceKobo: 100 },
                { options: [{ name: "texture", value: "Curly" }, ...length("14")], priceKobo: 100 },
            ],
        }).expect(201);
        expect(res.body.product.options).toEqual([
            { name: "Length", values: ["12", "14"] },
            { name: "Texture", values: ["Curly"] },
        ]);
        // Stored in the product's option order and spelling.
        expect(res.body.product.variants[1].options).toEqual([
            ...length("14"),
            { name: "Texture", value: "Curly" },
        ]);

        const uneven = await createProduct({
            name: "Uneven",
            variants: [
                { options: length("12"), priceKobo: 100 },
                { options: [], priceKobo: 100 },
            ],
        }).expect(400);
        expect(uneven.body.error.fields.variants).toMatch(/same options/);
    });

    it("backs the rules with database constraints", async () => {
        const res = await createProduct({
            name: "Bob",
            variants: [
                { options: length("12"), priceKobo: 100 },
                { options: length("14"), priceKobo: 100 },
            ],
        }).expect(201);
        const [first, second] = res.body.product.variants;
        const firstKey = await prisma.productVariant.findUniqueOrThrow({
            where: { id: first.id },
            select: { optionsKey: true },
        });
        await expect(
            prisma.productVariant.update({ where: { id: second.id }, data: firstKey }),
        ).rejects.toThrow(/productId.*optionsKey|optionsKey/);
        await expect(
            prisma.$executeRaw`UPDATE "Product" SET options = '{}'::jsonb WHERE id = ${res.body.product.id}::uuid`,
        ).rejects.toThrow(/Product_options_array/);
    });

    it("defaults to the first variant", async () => {
        const res = await createProduct({
            name: "Bob",
            variants: [
                { options: length("10"), priceKobo: 100 },
                { options: length("12"), priceKobo: 100 },
            ],
        }).expect(201);
        expect(res.body.product.variants[0].isDefault).toBe(true);
    });

    it("rejects duplicate options, a default outside the list, an empty list and too many", async () => {
        const same = await createProduct({
            name: "Bob",
            variants: [
                { options: length("10"), priceKobo: 100 },
                { options: [{ name: "length", value: "10" }], priceKobo: 100 },
            ],
        }).expect(400);
        expect(same.body.error.fields).toHaveProperty("variants");

        const outside = await createProduct({
            name: "Bob",
            variants: [{ priceKobo: 100 }],
            defaultIndex: 1,
        }).expect(400);
        expect(outside.body.error.fields).toHaveProperty("defaultIndex");

        await createProduct({ name: "Bob", variants: [] }).expect(400);
        const tooMany = Array.from({ length: 51 }, (_, i) => ({
            options: length(String(i)),
            priceKobo: 100,
        }));
        await createProduct({ name: "Bob", variants: tooMany }).expect(400);
    });

    it("reports which variant is wrong", async () => {
        const res = await createProduct({
            name: "Bob",
            variants: [
                { options: length("10"), priceKobo: 100 },
                { options: length("12"), priceKobo: 100, compareAtPriceKobo: 50 },
            ],
        }).expect(400);
        expect(res.body.error.fields).toHaveProperty("variants.1.compareAtPriceKobo");
    });

    it("saves nothing when one variant fails", async () => {
        await createProduct({ name: "Taken", variants: [{ sku: "T-1", priceKobo: 100 }] }).expect(
            201,
        );
        await createProduct({
            name: "Bob",
            variants: [
                { options: length("10"), priceKobo: 100, openingStock: 3 },
                { options: length("12"), sku: "T-1", priceKobo: 100 },
            ],
        }).expect(409);
        expect(await prisma.product.count({ where: { name: "Bob" } })).toBe(0);
        expect(await prisma.inventoryMovement.count()).toBe(0);
    });
});
