import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../../app.js";
import { prisma } from "../../lib/prisma.js";
import { loginAs, signedInOwner, type OwnerClient } from "../../test/helpers.js";
import { addMedia, createStyle, setStock } from "./storefront-fixtures.js";

vi.mock("../../lib/cloudinary-admin.js", () => ({
    getResource: vi.fn(),
    destroyResource: vi.fn(),
    destroyInBackground: vi.fn(),
}));

const app = createApp();
let owner: OwnerClient;
const visitor = (path: string) => request(app).get(path);

beforeEach(async () => {
    owner = await signedInOwner(app);
});

describe("public style", () => {
    it("shows only what a shopper may see", async () => {
        const product = await createStyle(owner, {
            name: "Signature Body Wave",
            prices: [6_500_000, 8_500_000],
            media: ["IMAGE", "VIDEO"],
        });
        await prisma.productVariant.updateMany({ data: { costPriceKobo: 3_000_000 } });
        await setStock(product.variants[0]!.id, 5);

        const res = await visitor(`/public/styles/${product.slug}`).expect(200);
        const { style } = res.body;
        // The allowlist: anything new here must be safe to show the public.
        expect(Object.keys(style).sort()).toEqual([
            "category",
            "description",
            "features",
            "media",
            "name",
            "options",
            "previewImageUrl",
            "price",
            "reviews",
            "slug",
            "variants",
        ]);
        expect(Object.keys(style.variants[0]).sort()).toEqual([
            "compareAtPriceKobo",
            "id",
            "inStock",
            "isDefault",
            "options",
            "priceKobo",
        ]);
        expect(Object.keys(style.media[0]).sort()).toEqual([
            "cardUrl",
            "durationSec",
            "height",
            "id",
            "kind",
            "label",
            "posterUrl",
            "url",
            "width",
        ]);
        expect(JSON.stringify(res.body)).not.toMatch(/costPrice|onHand|reserved|sku|tags|publicId/);
        expect(style.previewImageUrl).toMatch(
            /\/video\/authenticated\/s--[\w-]{8}--\/so_0,c_fill,w_800,h_800/,
        );
        expect(style.price).toEqual({ minKobo: 6_500_000, maxKobo: 8_500_000 });
        expect(style.variants.map((v: { inStock: boolean }) => v.inStock)).toEqual([true, false]);
    });

    it("leads with the video and leaves out media still converting", async () => {
        const product = await createStyle(owner, { name: "Bob", media: ["IMAGE", "VIDEO"] });
        await addMedia(product.id, "VIDEO", "PROCESSING", 2);
        const { style } = (await visitor(`/public/styles/${product.slug}`).expect(200)).body;
        expect(style.media.map((m: { kind: string }) => m.kind)).toEqual(["VIDEO", "IMAGE"]);
        expect(style.media[0].url).toMatch(/\/video\/authenticated\/s--[\w-]{8}--\/ac_none,/);
        expect(style.media[0].label).toBe("The hairline");
    });

    it("counts held pieces as sold and hides versions not on sale", async () => {
        const product = await createStyle(owner, {
            name: "Kinky Straight",
            prices: [1, 2, 3].map((n) => n * 1_000_000),
        });
        const [first, second, third] = product.variants;
        await setStock(first!.id, 2, 2);
        await setStock(second!.id, 3, 1);
        await prisma.productVariant.update({ where: { id: third!.id }, data: { isActive: false } });

        const { style } = (await visitor(`/public/styles/${product.slug}`).expect(200)).body;
        expect(style.variants.map((v: { inStock: boolean }) => v.inStock)).toEqual([false, true]);
        // The hidden version's length is not offered.
        expect(style.options).toEqual([{ name: "Length", values: ['16"', '18"'] }]);
    });

    it("is not found while a draft or before its publish time", async () => {
        const draft = await createStyle(owner, { name: "Draft Style", status: "DRAFT" });
        const later = await createStyle(owner, {
            name: "Later Style",
            publishAt: new Date(Date.now() + 3_600_000).toISOString(),
        });
        await visitor(`/public/styles/${draft.slug}`).expect(404);
        await visitor(`/public/styles/${later.slug}`).expect(404);
        await visitor("/public/styles/no-such-style").expect(404);
        await visitor("/public/styles/Not%20A%20Slug").expect(404);
    });

    it("may be cached for a minute by shared caches", async () => {
        const product = await createStyle(owner, { name: "Deep Wave" });
        const res = await visitor(`/public/styles/${product.slug}`).expect(200);
        expect(res.headers["cache-control"]).toBe("public, max-age=60, stale-while-revalidate=300");
        expect(res.headers["set-cookie"]).toBeUndefined();
    });

    it("never lets a cache keep an error", async () => {
        const missing = await visitor("/public/styles/no-such-style").expect(404);
        expect(missing.headers["cache-control"]).toBe("no-store");
        const invalid = await visitor("/public/styles?collection=nope").expect(400);
        expect(invalid.headers["cache-control"]).toBe("no-store");
    });

    it("answers the same whether or not the visitor is signed in", async () => {
        const product = await createStyle(owner, { name: "Same For All" });
        const cookie = await loginAs(app);
        const anonymous = await visitor(`/public/styles/${product.slug}`).expect(200);
        const signedIn = await visitor(`/public/styles/${product.slug}`)
            .set("Cookie", cookie)
            .expect(200);
        expect(signedIn.body).toEqual(anonymous.body);
        expect(signedIn.headers["set-cookie"]).toBeUndefined();
    });
});

describe("shop info", () => {
    it("shows the shop's contacts and only the trust items switched on", async () => {
        await owner
            .patch("/admin/settings", {
                name: "Deski Hairstyle",
                whatsappPhone: "08031234567",
                trustItems: [
                    { icon: "TRUCK", title: "Delivery", text: "1 to 3 days", enabled: true },
                    { icon: "SHIELD", title: "Secure", text: "Payment", enabled: false },
                    { icon: "CHAT", title: "Help", text: "On WhatsApp", enabled: true },
                ],
            })
            .expect(200);
        const { shop } = (await visitor("/public/shop").expect(200)).body;
        expect(shop).toMatchObject({ name: "Deski Hairstyle", whatsappPhone: "+2348031234567" });
        expect(shop.trustItems).toEqual([
            { icon: "TRUCK", title: "Delivery", text: "1 to 3 days" },
            { icon: "CHAT", title: "Help", text: "On WhatsApp" },
        ]);
        expect(JSON.stringify(shop)).not.toMatch(/watermark|storefrontUrl|logoPublicId|enabled/);
    });
});
