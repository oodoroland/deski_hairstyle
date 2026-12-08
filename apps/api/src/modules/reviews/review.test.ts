import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../../app.js";
import { signParams } from "../../lib/cloudinary.js";
import { prisma } from "../../lib/prisma.js";
import { signedInOwner, type OwnerClient } from "../../test/helpers.js";
import { productWithStock } from "../../test/order-fixtures.js";

const admin = vi.hoisted(() => {
    const destroyResource = vi.fn();
    return {
        getResource: vi.fn(),
        destroyResource,
        destroyInBackground: (files: { resourceType: string; publicId: string }[]) =>
            files.forEach((f) => destroyResource(f.resourceType, f.publicId)),
    };
});
vi.mock("../../lib/cloudinary-admin.js", () => admin);

const app = createApp();
const SECRET = "test-only-not-a-real-secret"; // vitest.config.ts
const STREAM = "ac_none,c_limit,w_720,q_auto,vc_auto,f_mp4";
let owner: OwnerClient;
let counter = 0;

/** What the browser sends back after uploading, signed as Cloudinary would. */
function uploaded(kind: "IMAGE" | "VIDEO", folder = "deski/reviews") {
    counter += 1;
    const publicId = `${folder}/file${counter}`;
    const version = 1712345678;
    return {
        kind,
        publicId,
        version,
        signature: signParams({ public_id: publicId, version }, SECRET),
    };
}
const image = {
    resourceType: "image",
    width: 1080,
    height: 1350,
    bytes: 400_000,
    durationSec: null,
    derived: [],
};
const video = (durationSec: number, derived: string[] = []) => ({
    resourceType: "video",
    width: 1080,
    height: 1920,
    bytes: 9_000_000,
    durationSec,
    derived,
});
const shop = () => request(app).get("/public/reviews").expect(200);
const post = (body: object) => owner.post("/admin/reviews", body);

beforeEach(async () => {
    admin.getResource.mockReset().mockResolvedValue(image);
    admin.destroyResource.mockReset().mockResolvedValue(undefined);
    owner = await signedInOwner(app);
});

describe("reviews the owner posts", () => {
    it("go live at once, with the style and watermarked photos, and nothing private", async () => {
        const style = await productWithStock(owner, "Body Wave", [3]);
        const res = await post({
            name: "Ada",
            quote: "The hair is so soft and full!",
            productId: style.id,
            media: [uploaded("IMAGE"), uploaded("IMAGE")],
        }).expect(201);
        expect(res.body.review).toMatchObject({ status: "APPROVED", source: "OWNER", name: "Ada" });

        const { reviews } = (await shop()).body;
        expect(reviews).toHaveLength(1);
        expect(Object.keys(reviews[0]).sort()).toEqual(["id", "media", "name", "quote", "style"]);
        expect(reviews[0].style).toEqual({ name: "Body Wave", slug: "body-wave" });
        expect(reviews[0].media).toHaveLength(2);
        expect(reviews[0].media[0].url).toContain("/image/authenticated/s--");
        expect(JSON.stringify(reviews)).not.toContain("publicId");
    });

    it("refuse a file that breaks a rule, deleting every file of the review", async () => {
        admin.getResource
            .mockResolvedValueOnce(image)
            .mockResolvedValueOnce({ ...image, bytes: 50_000_000 });
        const res = await post({
            name: "Ada",
            quote: "Great",
            media: [uploaded("IMAGE"), uploaded("IMAGE")],
        }).expect(400);
        expect(res.body.error.fields.upload).toMatch(/up to 10 MB/);
        expect(admin.destroyResource).toHaveBeenCalledTimes(2);
        expect(await prisma.review.count()).toBe(0);
    });

    it("take one video or up to three photos, from the reviews folder only", async () => {
        await post({ name: "Ada", quote: "Great", media: [] }).expect(400);
        await post({
            name: "Ada",
            quote: "Great",
            media: [uploaded("VIDEO"), uploaded("IMAGE")],
        }).expect(400);
        const elsewhere = await post({
            name: "Ada",
            quote: "Great",
            media: [uploaded("IMAGE", "deski/products")],
        }).expect(400);
        expect(elsewhere.body.error.fields.upload).toMatch(/could not be verified/);
        await post({ name: "", quote: "Great", media: [uploaded("IMAGE")] }).expect(400);
        await post({ name: "Ada", quote: "x".repeat(201), media: [uploaded("IMAGE")] }).expect(400);
    });

    it("show a video in the shop only once it is converted", async () => {
        admin.getResource.mockResolvedValue(video(20));
        await post({ name: "Ada", quote: "Natural hairline", media: [uploaded("VIDEO")] }).expect(
            201,
        );
        expect((await shop()).body.reviews).toHaveLength(0);

        admin.getResource.mockResolvedValue(video(20, [STREAM]));
        await owner.get("/admin/reviews").expect(200);
        const [review] = (await shop()).body.reviews;
        expect(review.media[0]).toMatchObject({ kind: "VIDEO" });
        expect(review.media[0].posterUrl).toContain("/video/authenticated/");
    });

    it("can be taken down, shown again and deleted with their files", async () => {
        const { id } = (
            await post({ name: "Ada", quote: "Great", media: [uploaded("IMAGE")] }).expect(201)
        ).body.review;
        await owner.post(`/admin/reviews/${id}/unapprove`).expect(200);
        expect((await shop()).body.reviews).toHaveLength(0);
        const waiting = await owner.get("/admin/reviews?status=PENDING").expect(200);
        expect(waiting.body.reviews.map((r: { id: string }) => r.id)).toEqual([id]);

        await owner.post(`/admin/reviews/${id}/approve`).expect(200);
        expect((await shop()).body.reviews).toHaveLength(1);

        await owner.delete(`/admin/reviews/${id}`).expect(204);
        expect((await shop()).body.reviews).toHaveLength(0);
        expect(admin.destroyResource).toHaveBeenCalledWith(
            "image",
            expect.stringMatching(/^deski\/reviews\//),
        );
        await owner.delete(`/admin/reviews/${id}`).expect(404);
    });

    it("show on their style's page, and the shop asks for as many as it shows", async () => {
        const wave = await productWithStock(owner, "Body Wave", [3]);
        await productWithStock(owner, "Short Bob", [3]);
        const bob = await prisma.product.findFirstOrThrow({ where: { name: "Short Bob" } });
        for (const [name, productId] of [
            ["Ada", wave.id],
            ["Bisi", bob.id],
            ["Chi", null],
        ] as const) {
            await post({ name, quote: "Love it", productId, media: [uploaded("IMAGE")] }).expect(
                201,
            );
        }

        const page = await request(app).get("/public/styles/body-wave").expect(200);
        expect(page.body.style.reviews.map((r: { name: string }) => r.name)).toEqual(["Ada"]);
        const names = async (query: string) =>
            (await request(app).get(`/public/reviews${query}`).expect(200)).body.reviews.map(
                (r: { name: string }) => r.name,
            );
        expect(await names("?limit=2")).toEqual(["Chi", "Bisi"]);
        expect(await names("")).toEqual(["Chi", "Bisi", "Ada"]);
        await request(app).get("/public/reviews?limit=61").expect(400);
        await request(app).get("/public/reviews?limit=all").expect(400);
    });

    it("are for the owner only", async () => {
        await request(app).get("/admin/reviews").expect(401);
    });
});
