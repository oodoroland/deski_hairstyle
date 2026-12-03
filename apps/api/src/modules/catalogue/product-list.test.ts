import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../app.js";
import { signedInOwner, type OwnerClient } from "../../test/helpers.js";
import { stockStatus } from "./product-list-service.js";

const app = createApp();
let owner: OwnerClient;

type Listed = { name: string; onHand: number; stockStatus: string; sku: string };
const names = (body: { items: Listed[] }) => body.items.map((item) => item.name);

async function product(name: string, openingStock: number, extra: object = {}) {
    const res = await owner
        .post("/admin/products", { name, ...extra, variants: [{ priceKobo: 1000, openingStock }] })
        .expect(201);
    return res.body.product as { id: string; variants: { id: string; sku: string }[] };
}

beforeEach(async () => {
    owner = await signedInOwner(app);
});

describe("product list", () => {
    it("classifies stock: 0 out, 1–3 low, above in", () => {
        expect([0, 1, 3, 4].map(stockStatus)).toEqual(["out", "low", "low", "in"]);
    });

    it("returns the default variant's price, old price and SKU with summed active stock", async () => {
        const bob = await owner
            .post("/admin/products", {
                name: "Bob",
                variants: [
                    {
                        sku: "BOB-1",
                        options: [{ name: "Length", value: "16" }],
                        priceKobo: 8000,
                        compareAtPriceKobo: 9000,
                        openingStock: 2,
                    },
                ],
            })
            .expect(201);
        const id = bob.body.product.id;
        const extra = await owner
            .post(`/admin/products/${id}/variants`, {
                options: [{ name: "Length", value: "20" }],
                priceKobo: 9500,
                openingStock: 5,
            })
            .expect(201);

        const res = await owner.get("/admin/products").expect(200);
        expect(res.body.items[0]).toMatchObject({
            name: "Bob",
            sku: "BOB-1",
            priceKobo: 8000,
            compareAtPriceKobo: 9000,
            variantCount: 2,
            onHand: 7,
            stockStatus: "in",
        });

        // Inactive variants do not count towards stock.
        await owner
            .patch(`/admin/products/${id}/variants/${extra.body.variant.id}`, { isActive: false })
            .expect(200);
        const after = await owner.get("/admin/products").expect(200);
        expect(after.body.items[0]).toMatchObject({ onHand: 2, stockStatus: "low" });
    });

    it("filters by status and category, and searches names and SKUs", async () => {
        const wigs = await owner.post("/admin/categories", { name: "Wigs" }).expect(201);
        await product("Curly Wig", 10, { categoryId: wigs.body.category.id });
        await product("Bob Wig", 2, { categoryId: wigs.body.category.id });
        const frontal = await product("Closure Frontal", 0);

        const byStatus = async (status: string) =>
            names((await owner.get(`/admin/products?status=${status}`).expect(200)).body);
        expect(await byStatus("in")).toEqual(["Curly Wig"]);
        expect(await byStatus("low")).toEqual(["Bob Wig"]);
        expect(await byStatus("out")).toEqual(["Closure Frontal"]);

        const inWigs = await owner
            .get(`/admin/products?categoryId=${wigs.body.category.id}&sort=name&dir=asc`)
            .expect(200);
        expect(names(inWigs.body)).toEqual(["Bob Wig", "Curly Wig"]);
        expect(inWigs.body.total).toBe(2);

        const byName = await owner.get("/admin/products?q=wig").expect(200);
        expect(byName.body.total).toBe(2);
        const sku = frontal.variants[0]!.sku.toLowerCase();
        const bySku = await owner.get(`/admin/products?q=${sku}`).expect(200);
        expect(names(bySku.body)).toEqual(["Closure Frontal"]);
    });

    it("treats % and _ in search as plain text", async () => {
        await product("Silk 100% Human", 1);
        await product("Silk 1000 Human", 1);
        const res = await owner.get(`/admin/products?q=${encodeURIComponent("100%")}`).expect(200);
        expect(names(res.body)).toEqual(["Silk 100% Human"]);
        const underscore = await owner.get("/admin/products?q=_").expect(200);
        expect(underscore.body.total).toBe(0);
    });

    it("sorts by name or last update, and pages with a stable order", async () => {
        const a = await product("alpha", 1);
        await product("Bravo", 1);
        await product("charlie", 1);

        const asc = await owner.get("/admin/products?sort=name&dir=asc").expect(200);
        expect(names(asc.body)).toEqual(["alpha", "Bravo", "charlie"]);

        // Editing a variant moves the product to the top of "recently updated".
        await owner
            .patch(`/admin/products/${a.id}/variants/${a.variants[0]!.id}`, { priceKobo: 1200 })
            .expect(200);
        const recent = await owner.get("/admin/products?limit=2").expect(200);
        expect(names(recent.body)).toEqual(["alpha", "charlie"]);
        expect(recent.body).toMatchObject({ page: 1, limit: 2, total: 3 });
        const second = await owner.get("/admin/products?limit=2&page=2").expect(200);
        expect(names(second.body)).toEqual(["Bravo"]);
    });

    it("summarises stock across all products", async () => {
        await product("A", 10);
        await product("B", 3);
        await product("C", 0);
        await product("D", 0);
        const res = await owner.get("/admin/products/summary").expect(200);
        expect(res.body).toEqual({
            total: 4,
            inStock: 1,
            lowStock: 1,
            outOfStock: 2,
            lowStockThreshold: 3,
        });
    });

    it("rejects bad filters", async () => {
        await owner.get("/admin/products?status=maybe").expect(400);
        await owner.get("/admin/products?categoryId=nope").expect(400);
        await owner.get("/admin/products?sort=price").expect(400);
        await owner.get("/admin/products?limit=101").expect(400);
    });
});
