import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../../app.js";
import { signedInOwner, type OwnerClient } from "../../test/helpers.js";
import { prisma } from "../../lib/prisma.js";
import { placeOrder } from "../../test/order-fixtures.js";
import { createCategory, createStyle, setStock } from "./storefront-fixtures.js";

vi.mock("../../lib/cloudinary-admin.js", () => ({
    getResource: vi.fn(),
    destroyResource: vi.fn(),
    destroyInBackground: vi.fn(),
}));

const app = createApp();
let owner: OwnerClient;
const visitor = (path: string) => request(app).get(path);
const names = (res: request.Response) =>
    (res.body.styles as { name: string }[]).map((style) => style.name);

beforeEach(async () => {
    owner = await signedInOwner(app);
});

/** Sells `quantity` pieces of a style's first version in a completed order. */
async function sell(style: { variants: { id: string }[] }, quantity: number) {
    const variantId = style.variants[0]!.id;
    await setStock(variantId, quantity);
    const order = await placeOrder(owner, [{ variantId, quantity }]).expect(201);
    await owner.post(`/admin/orders/${order.body.order.id}/complete`).expect(200);
}

describe("showroom list", () => {
    it("lists visible styles newest first, those with media ahead, as cards only", async () => {
        await createStyle(owner, { name: "Older Wave" });
        await createStyle(owner, { name: "Newer Bob", media: ["VIDEO", "IMAGE"] });
        await createStyle(owner, { name: "No Media", media: [] });
        await createStyle(owner, { name: "Draft Style", status: "DRAFT" });

        const res = await visitor("/public/styles").expect(200);
        expect(names(res)).toEqual(["Newer Bob", "Older Wave", "No Media"]);
        expect(Object.keys(res.body.styles[0]).sort()).toEqual([
            "compareAtKobo",
            "hasVideo",
            "imageUrl",
            "inStock",
            "isNew",
            "lengths",
            "name",
            "price",
            "slug",
        ]);
        expect(res.body.styles.map((s: { hasVideo: boolean }) => s.hasVideo)).toEqual([
            true,
            false,
            false,
        ]);
        expect(res.body.styles[2].imageUrl).toBeNull();
        expect(res.headers["cache-control"]).toBe("public, no-cache");
    });

    it("tells a card its lengths on sale and whether it is new", async () => {
        const fresh = await createStyle(owner, {
            name: "Fresh Bob",
            prices: [6_000_000, 7_000_000],
        });
        const old = await createStyle(owner, { name: "Old Wave" });
        await prisma.product.update({
            where: { id: old.id },
            data: { createdAt: new Date(Date.now() - 31 * 86_400_000) },
        });
        // A version taken off sale takes its length off the card.
        await prisma.productVariant.update({
            where: { id: fresh.variants[1]!.id },
            data: { isActive: false },
        });

        const res = await visitor("/public/styles").expect(200);
        const cards = Object.fromEntries(
            (res.body.styles as { name: string; lengths: string[]; isNew: boolean }[]).map((s) => [
                s.name,
                { lengths: s.lengths, isNew: s.isNew },
            ]),
        );
        expect(cards).toEqual({
            "Fresh Bob": { lengths: ['16"'], isNew: true },
            "Old Wave": { lengths: ['16"'], isNew: false },
        });
    });

    it("gives a card the old price of its cheapest version, when it has one", async () => {
        await createStyle(owner, {
            name: "Sale Bob",
            prices: [9_000_000, 7_000_000],
            compareAt: [null, 8_500_000],
        });
        await createStyle(owner, {
            name: "Pricier Sale",
            prices: [6_000_000, 9_000_000],
            compareAt: [null, 12_000_000],
        });

        const res = await visitor("/public/styles").expect(200);
        const was = Object.fromEntries(
            (res.body.styles as { name: string; compareAtKobo: number | null }[]).map((s) => [
                s.name,
                s.compareAtKobo,
            ]),
        );
        expect(was).toEqual({ "Pricier Sale": null, "Sale Bob": 8_500_000 });
    });

    it("filters by category, and the shop lists only categories with styles", async () => {
        const bobs = await createCategory(owner, "Bob");
        const empty = await createCategory(owner, "Empty");
        const short = await createStyle(owner, { name: "Short Bob", categoryId: bobs });
        await createStyle(owner, { name: "Wave" });
        await createStyle(owner, { name: "Hidden", categoryId: empty, status: "DRAFT" });

        expect(names(await visitor("/public/styles?category=bob").expect(200))).toEqual([
            "Short Bob",
        ]);
        const { shop } = (await visitor("/public/shop").expect(200)).body;
        expect(shop.categories).toEqual([
            { name: "Bob", slug: "bob", imageUrl: expect.stringContaining(short.id) },
        ]);
        expect(shop.styleCount).toBe(2);
    });

    it("gives each category the photo of its newest style with media", async () => {
        const bobs = await createCategory(owner, "Bob");
        const waves = await createCategory(owner, "Wave");
        const older = await createStyle(owner, { name: "Older Bob", categoryId: bobs });
        await createStyle(owner, { name: "Newer Bob", categoryId: bobs, media: [] });
        await createStyle(owner, { name: "Bare Wave", categoryId: waves, media: [] });

        const { shop } = (await visitor("/public/shop").expect(200)).body;
        expect(shop.categories).toEqual([
            { name: "Bob", slug: "bob", imageUrl: expect.stringContaining(older.id) },
            { name: "Wave", slug: "wave", imageUrl: null },
        ]);
    });

    it("filters by look, and the shop lists only looks with styles, each with its photo", async () => {
        const glueless = await createStyle(owner, {
            name: "Glueless Bob",
            looks: ["GLUELESS", "EVERYDAY"],
        });
        await createStyle(owner, { name: "Bare Everyday", looks: ["EVERYDAY"], media: [] });
        await createStyle(owner, { name: "Hidden Party", looks: ["OCCASION"], status: "DRAFT" });

        expect(names(await visitor("/public/styles?look=everyday").expect(200))).toEqual([
            "Glueless Bob",
            "Bare Everyday",
        ]);
        expect(names(await visitor("/public/styles?look=occasion").expect(200))).toEqual([]);
        await visitor("/public/styles?look=bridal").expect(400);
        await visitor("/public/styles?look=everyday&category=bob").expect(400);

        const { shop } = (await visitor("/public/shop").expect(200)).body;
        expect(shop.looks).toEqual([
            { slug: "everyday", imageUrl: expect.stringContaining(glueless.id) },
            { slug: "glueless", imageUrl: expect.stringContaining(glueless.id) },
        ]);
    });

    it("keeps styles with a version on sale under 100k", async () => {
        await createStyle(owner, { name: "Budget", prices: [12_000_000, 9_000_000] });
        await createStyle(owner, { name: "Premium", prices: [15_000_000] });
        expect(names(await visitor("/public/styles?collection=under-100k").expect(200))).toEqual([
            "Budget",
        ]);
    });

    it("ranks best sellers by pieces sold in completed orders", async () => {
        const few = await createStyle(owner, { name: "Few" });
        const many = await createStyle(owner, { name: "Many" });
        await createStyle(owner, { name: "None" });
        await sell(few, 1);
        await sell(many, 3);
        const pending = await createStyle(owner, { name: "Pending Only" });
        await setStock(pending.variants[0]!.id, 5);
        await placeOrder(owner, [{ variantId: pending.variants[0]!.id, quantity: 5 }]).expect(201);

        expect(names(await visitor("/public/styles?collection=best-sellers").expect(200))).toEqual([
            "Many",
            "Few",
        ]);
    });

    it("lists the saved styles still on show, by slug", async () => {
        const bob = await createStyle(owner, { name: "Saved Bob" });
        const wave = await createStyle(owner, { name: "Saved Wave" });
        const hidden = await createStyle(owner, { name: "Saved Draft", status: "DRAFT" });
        await createStyle(owner, { name: "Not Saved" });

        const res = await visitor(
            `/public/styles?slugs=${bob.slug},${wave.slug},${hidden.slug},gone-style`,
        ).expect(200);
        expect(names(res).sort()).toEqual(["Saved Bob", "Saved Wave"]);
        await visitor("/public/styles?slugs=").expect(400);
        await visitor("/public/styles?slugs=Not%20A%20Slug").expect(400);
        await visitor(`/public/styles?slugs=${bob.slug}&look=everyday`).expect(400);
        const tooMany = Array.from({ length: 51 }, (_, i) => `style-${i}`).join(",");
        await visitor(`/public/styles?slugs=${tooMany}`).expect(400);
    });

    it("rejects unknown or combined filters", async () => {
        await visitor("/public/styles?collection=cheap").expect(400);
        await visitor("/public/styles?collection=in-stock").expect(400);
        await visitor("/public/styles?category=Not%20A%20Slug").expect(400);
        await visitor("/public/styles?collection=new-arrivals&category=bob").expect(400);
    });
});
