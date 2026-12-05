import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../app.js";
import { WEB_ORIGIN, signedInOwner, type OwnerClient } from "../../test/helpers.js";

const app = createApp();
let owner: OwnerClient;

beforeEach(async () => {
    owner = await signedInOwner(app);
});

describe("admin routes require a session", () => {
    it.each([
        ["get", "/admin/categories"],
        ["post", "/admin/categories"],
        ["get", "/admin/products"],
        ["post", "/admin/products"],
        ["patch", "/admin/products/00000000-0000-4000-8000-000000000000"],
        ["post", "/admin/products/00000000-0000-4000-8000-000000000000/variants"],
    ] as const)("%s %s returns 401", async (method, path) => {
        const res = await request(app)[method](path).set("Origin", WEB_ORIGIN).expect(401);
        expect(res.body.error.code).toBe("UNAUTHENTICATED");
    });
});

describe("categories", () => {
    it("creates, lists by name, renames and deletes", async () => {
        const wigs = await owner.post("/admin/categories", { name: "  Wigs " }).expect(201);
        expect(wigs.body.category).toEqual({
            id: expect.any(String),
            name: "Wigs",
            slug: "wigs",
            productCount: 0,
        });
        await owner.post("/admin/categories", { name: "Accessories" }).expect(201);

        const list = await owner.get("/admin/categories").expect(200);
        expect(list.body.items.map((c: { name: string }) => c.name)).toEqual([
            "Accessories",
            "Wigs",
        ]);

        const id = wigs.body.category.id;
        const renamed = await owner
            .patch(`/admin/categories/${id}`, { name: "Lace Wigs" })
            .expect(200);
        expect(renamed.body.category.slug).toBe("lace-wigs");

        await owner.delete(`/admin/categories/${id}`).expect(204);
        await owner.delete(`/admin/categories/${id}`).expect(404);
    });

    it("saves every name in title case, keeping capitals typed inside a word", async () => {
        const lace = await owner.post("/admin/categories", { name: "HD  lace wigs" }).expect(201);
        expect(lace.body.category).toMatchObject({ name: "HD Lace Wigs", slug: "hd-lace-wigs" });
        const renamed = await owner
            .patch(`/admin/categories/${lace.body.category.id}`, { name: "closures & frontals" })
            .expect(200);
        expect(renamed.body.category.name).toBe("Closures & Frontals");
    });

    it("rejects a duplicate name regardless of case and punctuation", async () => {
        await owner.post("/admin/categories", { name: "Hair Care" }).expect(201);
        const res = await owner.post("/admin/categories", { name: "hair-care!" }).expect(409);
        expect(res.body.error.code).toBe("CONFLICT");
    });

    it("rejects names with no letters or numbers, and unknown fields", async () => {
        const blank = await owner.post("/admin/categories", { name: "!!!" }).expect(400);
        expect(blank.body.error.fields).toHaveProperty("name");
        await owner.post("/admin/categories", { name: "Wigs", slug: "x" }).expect(400);
    });

    it("refuses to delete a category that products use", async () => {
        const category = await owner.post("/admin/categories", { name: "Wigs" }).expect(201);
        const categoryId = category.body.category.id;
        await owner
            .post("/admin/products", { name: "Bob", categoryId, variants: [{ priceKobo: 100 }] })
            .expect(201);

        const res = await owner.delete(`/admin/categories/${categoryId}`).expect(409);
        expect(res.body.error.message).toMatch(/products/);
        const list = await owner.get("/admin/categories").expect(200);
        expect(list.body.items[0].productCount).toBe(1);
    });

    it("returns 404 for malformed and unknown ids", async () => {
        await owner.patch("/admin/categories/not-a-uuid", { name: "X" }).expect(404);
        await owner
            .patch("/admin/categories/00000000-0000-4000-8000-000000000000", { name: "X" })
            .expect(404);
    });
});
