import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../app.js";
import { prisma } from "../../lib/prisma.js";
import { signedInOwner, type OwnerClient } from "../../test/helpers.js";

const app = createApp();
let owner: OwnerClient;

async function createVariant(name: string, openingStock?: number) {
    const res = await owner
        .post("/admin/products", {
            name,
            variants: [{ priceKobo: 100, ...(openingStock !== undefined ? { openingStock } : {}) }],
        })
        .expect(201);
    return res.body.product.variants[0] as { id: string; onHand: number };
}

const restock = (id: string, body: object) => owner.post(`/admin/inventory/${id}/restock`, body);
const adjust = (id: string, body: object) => owner.post(`/admin/inventory/${id}/adjust`, body);

async function movementsOf(variantId: string) {
    return prisma.inventoryMovement.findMany({
        where: { variantId },
        orderBy: { createdAt: "asc" },
    });
}

beforeEach(async () => {
    owner = await signedInOwner(app);
});

describe("inventory", () => {
    it("records opening stock as the first restock", async () => {
        const variant = await createVariant("Bob", 5);
        expect(variant.onHand).toBe(5);
        const [first, ...rest] = await movementsOf(variant.id);
        expect(rest).toHaveLength(0);
        expect(first).toMatchObject({
            delta: 5,
            reason: "RESTOCK",
            note: "Opening stock",
            onHandAfter: 5,
        });

        const empty = await createVariant("Pixie");
        expect(empty.onHand).toBe(0);
        expect(await movementsOf(empty.id)).toHaveLength(0);
    });

    it("restocks and adjusts with a movement for every change", async () => {
        const { id } = await createVariant("Bob");
        const res = await restock(id, { quantity: 10, note: "Delivery from Lagos" }).expect(201);
        expect(res.body).toMatchObject({
            variantId: id,
            onHand: 10,
            movement: {
                delta: 10,
                reason: "RESTOCK",
                note: "Delivery from Lagos",
                onHandAfter: 10,
            },
        });

        await adjust(id, { delta: -3, note: "Damaged in transit" }).expect(201);
        const history = await owner.get(`/admin/inventory/${id}/movements`).expect(200);
        expect(history.body.total).toBe(2);
        expect(history.body.items.map((m: { onHandAfter: number }) => m.onHandAfter)).toEqual([
            7, 10,
        ]);
    });

    it("never goes below zero, and leaves no movement when refused", async () => {
        const { id } = await createVariant("Bob", 2);
        const res = await adjust(id, { delta: -3, note: "Recount" }).expect(409);
        expect(res.body.error.message).toBe("Not enough stock: 2 on hand.");
        expect(await movementsOf(id)).toHaveLength(1);
        await adjust(id, { delta: -2, note: "Recount" }).expect(201);
    });

    it("validates input", async () => {
        const { id } = await createVariant("Bob");
        await restock(id, { quantity: 0 }).expect(400);
        await restock(id, { quantity: 1.5 }).expect(400);
        await restock(id, { quantity: 10_001 }).expect(400);
        await adjust(id, { delta: 0, note: "x" }).expect(400);
        const noNote = await adjust(id, { delta: -1, note: " " }).expect(400);
        expect(noNote.body.error.fields).toEqual({ note: "Say why the stock changed." });
        await owner
            .post("/admin/products", {
                name: "Neg",
                variants: [{ priceKobo: 1, openingStock: -1 }],
            })
            .expect(400);
    });

    it("returns 404 for unknown variants", async () => {
        const unknown = "00000000-0000-4000-8000-000000000000";
        await restock(unknown, { quantity: 1 }).expect(404);
        await adjust(unknown, { delta: -1, note: "x" }).expect(404);
        await owner.get(`/admin/inventory/${unknown}/movements`).expect(404);
        await restock("nope", { quantity: 1 }).expect(404);
    });

    it("adds up concurrent restocks and refuses concurrent over-removal", async () => {
        const { id } = await createVariant("Bob");
        await Promise.all(
            Array.from({ length: 10 }, () => restock(id, { quantity: 3 }).expect(201)),
        );

        const removals = await Promise.all(
            Array.from({ length: 10 }, () => adjust(id, { delta: -5, note: "Sold offline" })),
        );
        expect(removals.filter((r) => r.status === 201)).toHaveLength(6);
        expect(removals.filter((r) => r.status === 409)).toHaveLength(4);

        const variant = await prisma.productVariant.findUniqueOrThrow({ where: { id } });
        expect(variant.onHand).toBe(0);
        const movements = await movementsOf(id);
        expect(movements.reduce((sum, m) => sum + m.delta, 0)).toBe(0);
    });

    it("lists stock with search and a low-stock filter on active variants", async () => {
        const low = await createVariant("Bone Straight", 3);
        await createVariant("Body Wave", 4);
        const inactive = await owner
            .post("/admin/products", {
                name: "Curly",
                variants: [{ options: [{ name: "Length", value: "16" }], priceKobo: 100 }],
            })
            .expect(201);
        const curly = inactive.body.product;
        const extra = await owner
            .post(`/admin/products/${curly.id}/variants`, {
                options: [{ name: "Length", value: "20" }],
                priceKobo: 100,
            })
            .expect(201);
        await owner
            .patch(`/admin/products/${curly.id}/variants/${extra.body.variant.id}`, {
                isActive: false,
            })
            .expect(200);

        const all = await owner.get("/admin/inventory").expect(200);
        expect(all.body.total).toBe(4);
        expect(all.body.lowStockThreshold).toBe(3);

        const lowOnly = await owner.get("/admin/inventory?low=true").expect(200);
        const names = lowOnly.body.items.map((i: { productName: string }) => i.productName);
        expect(names).toEqual(["Bone Straight", "Curly"]);
        expect(lowOnly.body.items[0]).toMatchObject({ variantId: low.id, onHand: 3, isLow: true });

        const search = await owner.get("/admin/inventory?q=body").expect(200);
        expect(search.body.items.map((i: { productName: string }) => i.productName)).toEqual([
            "Body Wave",
        ]);
        await owner.get("/admin/inventory?low=yes").expect(400);
    });

    it("enforces the floor in the database itself", async () => {
        const { id } = await createVariant("Bob");
        await expect(
            prisma.productVariant.update({ where: { id }, data: { onHand: -1 } }),
        ).rejects.toThrow(/ProductVariant_onHand_not_negative/);
    });
});
