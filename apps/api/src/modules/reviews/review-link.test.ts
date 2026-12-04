import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../../app.js";
import { signParams } from "../../lib/cloudinary.js";
import { prisma } from "../../lib/prisma.js";
import { WEB_ORIGIN, signedInOwner, type OwnerClient } from "../../test/helpers.js";
import { placeOrder, productWithStock } from "../../test/order-fixtures.js";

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
const image = {
    resourceType: "image",
    width: 1080,
    height: 1350,
    bytes: 400_000,
    durationSec: null,
    derived: [],
};
let owner: OwnerClient;
let orderId: string;
let counter = 0;

function uploaded() {
    counter += 1;
    const publicId = `deski/reviews/buyer${counter}`;
    const version = 1712345678;
    return {
        kind: "IMAGE",
        publicId,
        version,
        signature: signParams({ public_id: publicId, version }, SECRET),
    };
}
/** The buyer: no session, only the link; browsers send their Origin on posts. */
const buyer = {
    get: (path: string) => request(app).get(path),
    post: (path: string, body: object) =>
        request(app).post(path).set("Origin", WEB_ORIGIN).send(body),
};
const review = (extra = {}) => ({
    name: "Ada",
    quote: "So soft!",
    consent: true,
    media: [uploaded()],
    ...extra,
});
const newLink = async () =>
    (await owner.post(`/admin/orders/${orderId}/review-link`).expect(201)).body;

beforeEach(async () => {
    admin.getResource.mockReset().mockResolvedValue(image);
    admin.destroyResource.mockReset().mockResolvedValue(undefined);
    owner = await signedInOwner(app);
    const style = await productWithStock(owner, "Body Wave", [3]);
    const order = await placeOrder(owner, [
        { variantId: style.variants[0]!.id, quantity: 1 },
    ]).expect(201);
    orderId = order.body.order.id;
});

describe("review links", () => {
    it("show the buyer their first name and style, and are never cached", async () => {
        const { token, expiresAt } = await newLink();
        expect(token).toMatch(/^[\w-]{43}$/);
        expect(new Date(expiresAt).getTime() - Date.now()).toBeGreaterThan(29 * 86_400_000);
        const res = await buyer.get(`/review-links/${token}`).expect(200);
        expect(res.body.link).toMatchObject({ firstName: "Ada", style: { name: "Body Wave" } });
        expect(res.headers["cache-control"]).toBe("no-store");
        expect(JSON.stringify(res.body)).not.toMatch(/0803|Obi/);
        // Only the hash is stored.
        expect(await prisma.reviewInvite.count({ where: { tokenHash: token } })).toBe(0);
    });

    it("take one review, which waits for the owner with the order's style", async () => {
        const { token } = await newLink();
        await buyer.post(`/review-links/${token}`, review()).expect(201);
        const waiting = await owner.get("/admin/reviews?status=PENDING").expect(200);
        expect(waiting.body.reviews[0]).toMatchObject({
            source: "BUYER",
            name: "Ada",
            product: { name: "Body Wave" },
        });
        expect((await request(app).get("/public/reviews")).body.reviews).toHaveLength(0);

        const again = await buyer.post(`/review-links/${token}`, review()).expect(409);
        expect(again.body.error.code).toBe("REVIEW_SENT");
        await buyer.get(`/review-links/${token}`).expect(409);
        await owner.post(`/admin/orders/${orderId}/review-link`).expect(409);
    });

    it("need the buyer's consent and a file", async () => {
        const { token } = await newLink();
        const res = await buyer
            .post(`/review-links/${token}`, review({ consent: false }))
            .expect(400);
        expect(res.body.error.fields.consent).toMatch(/Tick the box/);
        await buyer.post(`/review-links/${token}`, review({ media: [] })).expect(400);
    });

    it("stop working when replaced, when expired, or when the token is wrong", async () => {
        const first = await newLink();
        const second = await newLink();
        await buyer.get(`/review-links/${first.token}`).expect(404);
        await buyer.get(`/review-links/${second.token}`).expect(200);
        await buyer.get("/review-links/not-a-real-token").expect(404);

        await prisma.reviewInvite.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
        const expired = await buyer.get(`/review-links/${second.token}`).expect(410);
        expect(expired.body.error.code).toBe("LINK_EXPIRED");
        await buyer.post(`/review-links/${second.token}`, review()).expect(410);
    });

    it("hand out a few upload signatures per link, never unlimited", async () => {
        const { token } = await newLink();
        for (let i = 0; i < 10; i += 1) {
            const res = await buyer
                .post(`/review-links/${token}/upload-signature`, { purpose: "reviewImage" })
                .expect(200);
            expect(res.body.params.folder).toBe("deski/reviews");
        }
        const over = await buyer
            .post(`/review-links/${token}/upload-signature`, { purpose: "reviewImage" })
            .expect(429);
        expect(over.body.error.code).toBe("UPLOAD_LIMIT");
        await buyer
            .post(`/review-links/${token}/upload-signature`, { purpose: "productImage" })
            .expect(400);
    });

    it("are not made for cancelled orders, and only by the owner", async () => {
        await request(app)
            .post(`/admin/orders/${orderId}/review-link`)
            .set("Origin", WEB_ORIGIN)
            .expect(401);
        await owner.post(`/admin/orders/${orderId}/cancel`).expect(200);
        await owner.post(`/admin/orders/${orderId}/review-link`).expect(409);
    });
});
