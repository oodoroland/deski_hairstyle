import { createHash } from "node:crypto";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../../app.js";
import { prisma } from "../../lib/prisma.js";
import { signedInOwner } from "../../test/helpers.js";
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
const STREAM = "ac_none,c_limit,w_720,q_auto,vc_auto,f_mp4";

function notify(body: object, { timestamp = Math.floor(Date.now() / 1000), secret = SECRET } = {}) {
    const raw = JSON.stringify(body);
    const signature = createHash("sha1")
        .update(raw + timestamp + secret)
        .digest("hex");
    return request(app)
        .post("/webhooks/cloudinary")
        .set("Content-Type", "application/json")
        .set("X-Cld-Timestamp", String(timestamp))
        .set("X-Cld-Signature", signature)
        .send(raw);
}

let publicId: string;

beforeEach(async () => {
    admin.getResource.mockReset().mockResolvedValue({ derived: [STREAM] });
    const owner = await signedInOwner(app);
    const product = await productWithStock(owner, "Body Wave", [3]);
    publicId = "deski/products/clip1";
    await prisma.productMedia.create({
        data: {
            productId: product.id,
            publicId,
            kind: "VIDEO",
            status: "PROCESSING",
            position: 0,
            width: 1080,
            height: 1920,
            bytes: 1000,
            durationSec: 20,
        },
    });
});

const status = async () =>
    (await prisma.productMedia.findUniqueOrThrow({ where: { publicId }, select: { status: true } }))
        .status;

describe("Cloudinary notifications", () => {
    it("marks a video ready once Cloudinary confirms the conversion", async () => {
        await notify({ notification_type: "eager", public_id: publicId }).expect(200);
        expect(await status()).toBe("READY");
        expect(admin.getResource).toHaveBeenCalledWith("video", publicId);
        // A repeat is harmless and does not ask Cloudinary again.
        await notify({ notification_type: "eager", public_id: publicId }).expect(200);
        expect(admin.getResource).toHaveBeenCalledTimes(1);
    });

    it("does not trust the notification alone: the conversion must exist", async () => {
        admin.getResource.mockResolvedValue({ derived: [] });
        await notify({ notification_type: "eager", public_id: publicId }).expect(200);
        expect(await status()).toBe("PROCESSING");
    });

    it("refuses forged, unsigned and stale notifications", async () => {
        await notify({ public_id: publicId }, { secret: "wrong" }).expect(401);
        await request(app).post("/webhooks/cloudinary").send({ public_id: publicId }).expect(401);
        const threeHoursAgo = Math.floor(Date.now() / 1000) - 3 * 60 * 60;
        await notify({ public_id: publicId }, { timestamp: threeHoursAgo }).expect(401);
        expect(await status()).toBe("PROCESSING");
        expect(admin.getResource).not.toHaveBeenCalled();
    });

    it("needs no browser Origin (it comes from Cloudinary's servers)", async () => {
        const res = await notify({ public_id: "deski/products/unknown" });
        expect(res.status).toBe(200);
    });
});
