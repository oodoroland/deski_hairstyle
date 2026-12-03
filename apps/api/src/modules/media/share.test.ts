import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../../app.js";
import { prisma } from "../../lib/prisma.js";
import { signedInOwner, type OwnerClient } from "../../test/helpers.js";
import { encodeOverlayText } from "./media-renditions.js";

vi.mock("../../lib/cloudinary-admin.js", () => ({
    getResource: vi.fn(),
    destroyResource: vi.fn(),
}));

const app = createApp();
let owner: OwnerClient;
let productId: string;

beforeEach(async () => {
    owner = await signedInOwner(app);
    const res = await owner
        .post("/admin/products", {
            name: 'Body Wave, 24"/Lace',
            variants: [
                { options: [{ name: "Length", value: "20" }], priceKobo: 6_500_000 },
                { options: [{ name: "Length", value: "24" }], priceKobo: 8_500_000 },
            ],
        })
        .expect(201);
    productId = res.body.product.id;
});

const addMedia = (kind: "IMAGE" | "VIDEO", status: "READY" | "PROCESSING", position: number) =>
    prisma.productMedia.create({
        data: {
            productId,
            kind,
            status,
            position,
            publicId: `deski/products/${kind.toLowerCase()}${position}`,
            width: 1080,
            height: 1920,
            bytes: 1000,
            durationSec: kind === "VIDEO" ? 20 : null,
        },
    });
const share = () => owner.get(`/admin/products/${productId}/share`).expect(200);

describe("share to status", () => {
    it("writes a caption with the price range, the link and WhatsApp", async () => {
        await prisma.store.updateMany({
            data: { storefrontUrl: "https://deskihair.com", whatsappPhone: "+2348031234567" },
        });
        const res = await share();
        const slug = (await prisma.product.findUniqueOrThrow({ where: { id: productId } })).slug;
        expect(res.body).toMatchObject({
            link: `https://deskihair.com/styles/${slug}`,
            isPublic: true,
            file: null, // no media yet
        });
        expect(res.body.caption).toBe(
            [
                'Body Wave, 24"/Lace',
                "From ₦65,000",
                `Order here: https://deskihair.com/styles/${slug}`,
                "Or chat with us on WhatsApp: https://wa.me/2348031234567",
            ].join("\n"),
        );
    });

    it("links to the web app until the website address is set", async () => {
        const res = await share();
        expect(res.body.link).toMatch(/^http:\/\/localhost:3000\/styles\//);
    });

    it("shares the cover video in its status version, once it is ready", async () => {
        await addMedia("IMAGE", "READY", 0);
        await addMedia("VIDEO", "PROCESSING", 1);
        const card = await share();
        expect(card.body.file.kind).toBe("IMAGE"); // the video is not ready yet

        await prisma.productMedia.updateMany({
            where: { kind: "VIDEO" },
            data: { status: "READY" },
        });
        const res = await share();
        expect(res.body.file).toMatchObject({ kind: "VIDEO", mimeType: "video/mp4" });
        expect(res.body.file.filename).toMatch(/-status\.mp4$/);
        expect(res.body.file.url).toContain("/video/authenticated/s--");
        expect(res.body.file.url).toContain(
            "c_pad,w_720,h_1280,b_blurred:400:15,q_auto,vc_auto,f_mp4",
        );
    });

    it("makes a status card from the first photo, with name, price and link on it", async () => {
        await addMedia("IMAGE", "READY", 0);
        const res = await share();
        const { url } = res.body.file;
        expect(res.body.file).toMatchObject({ kind: "IMAGE", mimeType: "image/jpeg" });
        expect(url).toContain("c_fill,w_1080,h_1920,g_auto,q_auto,f_jpg");
        // Commas and slashes in the name are escaped twice for Cloudinary.
        expect(url).toContain(encodeOverlayText('Body Wave, 24"/Lace'));
        expect(encodeOverlayText('Body Wave, 24"/Lace')).toContain("%252C");
        expect(encodeOverlayText('Body Wave, 24"/Lace')).toContain("%252F");
        expect(url).toContain(encodeOverlayText("From ₦65,000"));
        expect(url).toContain("localhost%253A3000%252Fstyles%252Fbody-wave-24-lace");
    });

    it("escapes every URL delimiter in overlay text twice", () => {
        expect(encodeOverlayText("deskihair.com:3000/looks?x=1&y#2 + 50% @shop $5 (new)")).toBe(
            "%20deskihair.com%253A3000%252Flooks%253Fx%253D1%2526y%25232%20%252B%2050%2525%20%2540shop%20%25245%20%28new%29%20",
        );
    });

    it("says when the product is not visible to customers", async () => {
        await owner.patch(`/admin/products/${productId}`, { status: "DRAFT" }).expect(200);
        expect((await share()).body.isPublic).toBe(false);
        await owner.get("/admin/products/00000000-0000-4000-8000-000000000000/share").expect(404);
    });
});
