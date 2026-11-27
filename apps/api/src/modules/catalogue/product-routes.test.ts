import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../app.js";
import { signedInOwner, type OwnerClient } from "../../test/helpers.js";

const app = createApp();
let owner: OwnerClient;

beforeEach(async () => {
    owner = await signedInOwner(app);
});

function createProduct(body: object) {
    return owner.post("/admin/products", body);
}

describe("products", () => {
    it("creates a product with its default variant", async () => {
        const res = await createProduct({
            name: "Bone Straight",
            description: "Soft and silky.",
            variant: {
                sku: "bs-16",
                options: [{ name: "Length", value: "16 inch" }],
                priceKobo: 25_000_000,
            },
        }).expect(201);

        expect(res.body.product).toMatchObject({
            name: "Bone Straight",
            slug: "bone-straight",
            description: "Soft and silky.",
            category: null,
            variants: [
                {
                    sku: "BS-16",
                    options: [{ name: "Length", value: "16 inch" }],
                    priceKobo: 25_000_000,
                    isDefault: true,
                    isActive: true,
                },
            ],
        });
    });

    it("validates price and payload", async () => {
        for (const priceKobo of [0, -5, 10.5, "100"]) {
            const res = await createProduct({ name: "Bob", variant: { priceKobo } }).expect(400);
            expect(res.body.error.fields).toHaveProperty("variant.priceKobo");
        }
        await createProduct({ name: "Bob" }).expect(400);
        await createProduct({
            name: "Bob",
            variant: {
                priceKobo: 100,
                options: [
                    { name: "Length", value: "a" },
                    { name: "length", value: "b" },
                ],
            },
        }).expect(400);
    });

    it("rejects duplicate names and SKUs", async () => {
        await createProduct({ name: "Bob", variant: { sku: "B1", priceKobo: 100 } }).expect(201);
        const name = await createProduct({ name: "BOB", variant: { priceKobo: 100 } }).expect(409);
        expect(name.body.error.message).toMatch(/name/);
        const sku = await createProduct({
            name: "Pixie",
            variant: { sku: "b1", priceKobo: 100 },
        }).expect(409);
        expect(sku.body.error.message).toMatch(/SKU/);
    });

    it("rejects an unknown category", async () => {
        const res = await createProduct({
            name: "Bob",
            categoryId: "00000000-0000-4000-8000-000000000000",
            variant: { priceKobo: 100 },
        }).expect(400);
        expect(res.body.error.fields).toEqual({ categoryId: "Category not found." });
    });

    it("lists newest first with active price range and pagination", async () => {
        const first = await createProduct({ name: "First", variant: { priceKobo: 500 } }).expect(
            201,
        );
        await owner
            .post(`/admin/products/${first.body.product.id}/variants`, {
                options: [{ name: "Length", value: "20 inch" }],
                priceKobo: 900,
            })
            .expect(201);
        await createProduct({ name: "Second", variant: { priceKobo: 300 } }).expect(201);

        const page1 = await owner.get("/admin/products?limit=1").expect(200);
        expect(page1.body).toMatchObject({ page: 1, limit: 1, total: 2 });
        expect(page1.body.items[0].name).toBe("Second");

        const page2 = await owner.get("/admin/products?limit=1&page=2").expect(200);
        expect(page2.body.items[0]).toMatchObject({
            name: "First",
            variantCount: 2,
            minPriceKobo: 500,
            maxPriceKobo: 900,
        });
        await owner.get("/admin/products?limit=101").expect(400);
    });

    it("updates fields, moves category, and refreshes the slug", async () => {
        const created = await createProduct({ name: "Bob", variant: { priceKobo: 100 } }).expect(
            201,
        );
        const category = await owner.post("/admin/categories", { name: "Wigs" }).expect(201);
        const id = created.body.product.id;

        const res = await owner
            .patch(`/admin/products/${id}`, {
                name: "Bob Wig",
                categoryId: category.body.category.id,
            })
            .expect(200);
        expect(res.body.product).toMatchObject({
            slug: "bob-wig",
            category: { name: "Wigs" },
        });

        const cleared = await owner
            .patch(`/admin/products/${id}`, { categoryId: null })
            .expect(200);
        expect(cleared.body.product.category).toBeNull();
    });

    it("deletes a product and its variants", async () => {
        const created = await createProduct({ name: "Bob", variant: { priceKobo: 100 } }).expect(
            201,
        );
        const id = created.body.product.id;
        await owner.delete(`/admin/products/${id}`).expect(204);
        await owner.get(`/admin/products/${id}`).expect(404);
        await owner.get("/admin/products/not-a-uuid").expect(404);
    });

    it("generates unique SKUs from the product name, keeping owner-set ones", async () => {
        const first = await createProduct({
            name: "Bone Straight",
            variant: { priceKobo: 100 },
        }).expect(201);
        const second = await createProduct({
            name: "Body Wave",
            variant: { sku: " ", priceKobo: 100 },
        }).expect(201);
        const own = await createProduct({
            name: "Pixie",
            variant: { sku: "px-01", priceKobo: 100 },
        }).expect(201);

        const a: string = first.body.product.variants[0].sku;
        const b: string = second.body.product.variants[0].sku;
        expect(a).toMatch(/^BS-\d{4}$/);
        expect(b).toMatch(/^BW-\d{4}$/);
        expect(a.slice(3)).not.toBe(b.slice(3));
        expect(own.body.product.variants[0].sku).toBe("PX-01");

        // Renaming never changes an existing SKU.
        const renamed = await owner
            .patch(`/admin/products/${first.body.product.id}`, { name: "Silky Straight" })
            .expect(200);
        expect(renamed.body.product.variants[0].sku).toBe(a);
    });

    it("skips a generated SKU the owner already used", async () => {
        const probe = await createProduct({ name: "Probe", variant: { priceKobo: 100 } }).expect(
            201,
        );
        const next = Number(probe.body.product.variants[0].sku.split("-")[1]) + 1;
        const pad = (n: number) => String(n).padStart(4, "0");

        // The owner types the SKU that "Bob On Bay" (prefix BOB) would be generated next.
        await createProduct({
            name: "Other",
            variant: { sku: `BOB-${pad(next)}`, priceKobo: 100 },
        }).expect(201);
        const res = await createProduct({ name: "Bob On Bay", variant: { priceKobo: 100 } }).expect(
            201,
        );
        expect(res.body.product.variants[0].sku).toBe(`BOB-${pad(next + 1)}`);
    });
});
