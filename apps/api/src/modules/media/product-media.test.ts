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
        destroyInBackground: (
            files: { resourceType: string; publicId: string; deliveryType?: string }[],
        ) =>
            files.forEach((f) =>
                destroyResource(
                    f.resourceType,
                    f.publicId,
                    ...(f.deliveryType ? [f.deliveryType] : []),
                ),
            ),
    };
});
vi.mock("../../lib/cloudinary-admin.js", () => admin);

const app = createApp();
const SECRET = "test-only-not-a-real-secret"; // vitest.config.ts
let owner: OwnerClient;
let productId: string;
let counter = 0;

/** What the browser sends back after uploading, signed as Cloudinary would. */
function uploaded(kind: "IMAGE" | "VIDEO") {
    counter += 1;
    const publicId = `deski/products/file${counter}`;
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
const STREAM = "ac_none,c_limit,w_720,q_auto,vc_auto,f_mp4";

const media = () => owner.get(`/admin/products/${productId}/media`).expect(200);
const attach = (body: object) => owner.post(`/admin/products/${productId}/media`, body);

beforeEach(async () => {
    admin.getResource.mockReset().mockResolvedValue(image);
    admin.destroyResource.mockReset().mockResolvedValue(undefined);
    owner = await signedInOwner(app);
    productId = (await productWithStock(owner, "Body Wave", [3])).id;
});

describe("product media", () => {
    it("adds photos and videos in order, with signed watermark-ready URLs", async () => {
        await attach(uploaded("IMAGE")).expect(201);
        admin.getResource.mockResolvedValue(video(24, [STREAM]));
        const res = await attach(uploaded("VIDEO")).expect(201);
        const [photo, clip] = res.body.media;
        expect(photo).toMatchObject({
            kind: "IMAGE",
            status: "READY",
            position: 0,
            isCover: false,
        });
        expect(clip).toMatchObject({
            kind: "VIDEO",
            status: "READY",
            position: 1,
            durationSec: 24,
        });
        // The first ready video is the cover, wherever it sits.
        expect(clip.isCover).toBe(true);
        expect(photo.url).toMatch(
            /^https:\/\/res\.cloudinary\.com\/deski-test\/image\/authenticated\/s--[\w-]{8}--\/c_limit,w_1080,f_auto,q_auto\/deski\/products\/file\d+$/,
        );
        expect(clip.url).toContain(`/video/authenticated/s--`);
        expect(clip.url).toContain(STREAM);
        expect(clip.posterUrl).toContain("so_0,c_limit,w_720,q_auto,f_jpg");
        expect(JSON.stringify(res.body)).not.toContain("publicId");
    });

    it("adds the logo watermark to what customers see, not to dashboard thumbnails", async () => {
        await prisma.store.updateMany({
            data: {
                logoPublicId: "deski/brand/logo1",
                watermarkPosition: "TOP_LEFT",
                watermarkSize: 20,
            },
        });
        const res = await attach(uploaded("IMAGE")).expect(201);
        const [photo] = res.body.media;
        expect(photo.url).toContain(
            "/c_limit,w_1080,f_auto,q_auto/l_deski:brand:logo1,fl_relative,w_0.20,o_60/fl_layer_apply,g_north_west,x_24,y_24/",
        );
        expect(photo.thumbUrl).not.toContain("l_deski");
    });

    it("shows a video as processing until Cloudinary has converted it", async () => {
        admin.getResource.mockResolvedValue(video(30));
        const added = await attach(uploaded("VIDEO")).expect(201);
        expect(added.body.media[0]).toMatchObject({ status: "PROCESSING", isCover: false });

        admin.getResource.mockResolvedValue(video(30, [STREAM]));
        const later = await media();
        expect(later.body.media[0]).toMatchObject({ status: "READY", isCover: true });
    });

    it("refuses videos over 60 seconds and deletes the upload", async () => {
        admin.getResource.mockResolvedValue(video(75));
        const body = uploaded("VIDEO");
        const res = await attach(body).expect(400);
        expect(res.body.error.fields.upload).toBe(
            "Videos can be up to 60 seconds; this one is 75 seconds.",
        );
        expect(admin.destroyResource).toHaveBeenCalledWith("video", body.publicId);
        expect((await media()).body.media).toHaveLength(0);
    });

    it("allows five items, even when uploads arrive at the same time", async () => {
        const results = await Promise.all(
            Array.from({ length: 7 }, () => attach(uploaded("IMAGE"))),
        );
        expect(results.filter((r) => r.status === 201)).toHaveLength(5);
        const refused = results.filter((r) => r.status === 409);
        expect(refused).toHaveLength(2);
        expect(refused[0]!.body.error.message).toMatch(/up to 5 photos and videos/);
        expect(admin.destroyResource).toHaveBeenCalledTimes(2);
        const positions = (await media()).body.media.map((m: { position: number }) => m.position);
        expect(positions).toEqual([0, 1, 2, 3, 4]);
    });

    it("refuses uploads it cannot verify, or files Cloudinary does not have", async () => {
        await attach({ ...uploaded("IMAGE"), signature: "0".repeat(40) }).expect(400);
        admin.getResource.mockResolvedValue(null);
        const res = await attach(uploaded("IMAGE")).expect(400);
        expect(res.body.error.fields.upload).toMatch(/could not be found/);
    });

    it("labels, reorders and deletes, keeping positions in a row", async () => {
        for (let i = 0; i < 3; i++) await attach(uploaded("IMAGE")).expect(201);
        const [a, b, c] = (await media()).body.media.map((m: { id: string }) => m.id);

        const labelled = await owner
            .patch(`/admin/products/${productId}/media/${b}`, { label: " The Hairline " })
            .expect(200);
        expect(labelled.body.media[1].label).toBe("The Hairline");

        const reordered = await owner
            .put(`/admin/products/${productId}/media/order`, { ids: [c, a, b] })
            .expect(200);
        expect(reordered.body.media.map((m: { id: string }) => m.id)).toEqual([c, a, b]);
        await owner.put(`/admin/products/${productId}/media/order`, { ids: [c, a] }).expect(400);

        const after = await owner.delete(`/admin/products/${productId}/media/${c}`).expect(200);
        expect(
            after.body.media.map((m: { id: string; position: number }) => [m.id, m.position]),
        ).toEqual([
            [a, 0],
            [b, 1],
        ]);
        expect(admin.destroyResource).toHaveBeenCalledWith(
            "image",
            expect.stringMatching(/^deski\/products\//),
        );
    });

    it("removes media with its product", async () => {
        await attach(uploaded("IMAGE")).expect(201);
        await owner.delete(`/admin/products/${productId}`).expect(204);
        expect(await prisma.productMedia.count()).toBe(0);
        expect(admin.destroyResource).toHaveBeenCalledWith(
            "image",
            expect.stringMatching(/^deski\/products\//),
        );
    });

    it("backs the rules with database constraints", async () => {
        const base = {
            productId,
            kind: "IMAGE" as const,
            status: "READY" as const,
            width: 1,
            height: 1,
            bytes: 1,
        };
        await expect(
            prisma.productMedia.create({ data: { ...base, publicId: "x1", position: 5 } }),
        ).rejects.toThrow(/ProductMedia_at_most_five/);
        await expect(
            prisma.productMedia.create({
                data: { ...base, kind: "VIDEO", publicId: "x2", position: 0, durationSec: 90 },
            }),
        ).rejects.toThrow(/ProductMedia_video_length/);
        // Checked at commit: two items in one slot roll the whole transaction back.
        await expect(
            prisma.$transaction([
                prisma.productMedia.create({ data: { ...base, publicId: "x3", position: 0 } }),
                prisma.productMedia.create({ data: { ...base, publicId: "x4", position: 0 } }),
            ]),
        ).rejects.toThrow(/Unique/);
        expect(await prisma.productMedia.count()).toBe(0);
    });

    it("signs product uploads as authenticated, and videos with their conversions", async () => {
        const photo = await owner
            .post("/admin/media/upload-signature", { purpose: "productImage" })
            .expect(200);
        expect(photo.body.params).toMatchObject({
            type: "authenticated",
            folder: "deski/products",
        });
        const clip = await owner
            .post("/admin/media/upload-signature", { purpose: "productVideo" })
            .expect(200);
        expect(clip.body.uploadUrl).toMatch(/\/video\/upload$/);
        expect(clip.body.params).toMatchObject({
            type: "authenticated",
            eager: `${STREAM}|so_0,c_limit,w_720,q_auto,f_jpg|c_pad,w_720,h_1280,b_blurred:400:15,q_auto,vc_auto,f_mp4`,
            eager_async: "true",
        });
    });
});
