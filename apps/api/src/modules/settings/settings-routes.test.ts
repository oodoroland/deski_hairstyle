import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../app.js";
import { prisma } from "../../lib/prisma.js";
import { signedInOwner, type OwnerClient } from "../../test/helpers.js";

const app = createApp();
let owner: OwnerClient;

beforeEach(async () => {
    owner = await signedInOwner(app);
});

const trust = [
    { icon: "TRUCK", title: "Delivery", text: "Same day in Lekki", enabled: true },
    { icon: "CHAT", title: "Support", text: "WhatsApp 9am to 9pm", enabled: true },
    { icon: "RETURN", title: "Returns", text: "", enabled: false },
];

describe("store settings", () => {
    it("starts with the shop name, defaults and the starting trust strip", async () => {
        const res = await owner.get("/admin/settings").expect(200);
        expect(res.body.settings).toMatchObject({
            name: "Deski Hairstyle",
            whatsappPhone: null,
            logoPublicId: null,
            logoUrl: null,
            uploadsEnabled: true,
            watermarkEnabled: true,
            watermarkPosition: "BOTTOM_RIGHT",
            watermarkSize: 18,
            watermarkOpacity: 60,
        });
        expect(res.body.settings.trustItems).toHaveLength(3);
        expect(res.body.settings.trustItems[0]).toMatchObject({ icon: "TRUCK", enabled: true });
    });

    it("saves one section at a time, tidying what people type", async () => {
        const res = await owner
            .patch("/admin/settings", {
                name: "  Deski Hair  ",
                whatsappPhone: "0803 123 4567",
                contactEmail: "hello@deskihair.com",
                instagramHandle: "https://instagram.com/deski.hair/",
                tiktokHandle: "tiktok.com/@deskihair",
                storefrontUrl: "https://deskihair.com/",
            })
            .expect(200);
        expect(res.body.settings).toMatchObject({
            name: "Deski Hair",
            whatsappPhone: "+2348031234567",
            contactEmail: "hello@deskihair.com",
            instagramHandle: "deski.hair",
            tiktokHandle: "deskihair",
            storefrontUrl: "https://deskihair.com",
            watermarkSize: 18, // untouched sections stay as they were
        });

        const cleared = await owner.patch("/admin/settings", { whatsappPhone: "" }).expect(200);
        expect(cleared.body.settings.whatsappPhone).toBeNull();
    });

    it("saves the trust strip and the watermark", async () => {
        const res = await owner
            .patch("/admin/settings", {
                trustItems: trust,
                watermarkEnabled: false,
                watermarkPosition: "CENTER",
                watermarkSize: 30,
                watermarkOpacity: 40,
            })
            .expect(200);
        expect(res.body.settings.trustItems).toEqual(trust);
        expect(res.body.settings).toMatchObject({
            watermarkEnabled: false,
            watermarkPosition: "CENTER",
            watermarkSize: 30,
            watermarkOpacity: 40,
        });
    });

    it("explains what is wrong, field by field", async () => {
        const res = await owner
            .patch("/admin/settings", {
                name: "",
                whatsappPhone: "12",
                contactEmail: "not-an-email",
                instagramHandle: "has spaces",
                storefrontUrl: "deskihair.com/shop",
                trustItems: trust.slice(0, 2),
                watermarkSize: 80,
                logoPublicId: "sneaky",
            })
            .expect(400);
        expect(res.body.error.fields).toMatchObject({
            name: "Enter the shop name.",
            whatsappPhone: expect.stringContaining("0803 123 4567"),
            contactEmail: "Enter a valid email address.",
            instagramHandle: "Enter the handle, e.g. @deskihair.",
            storefrontUrl: expect.stringContaining("https://deskihair.com"),
            trustItems: "The trust strip has three items.",
            watermarkSize: "At most 40%.",
        });
        // The logo is set only by the upload flow, never by this form.
        expect(res.body.error.fields.body).toMatch(/logoPublicId/);
    });

    it("needs a signed-in owner", async () => {
        await request(app).get("/admin/settings").expect(401);
    });

    it("backs the rules with database constraints", async () => {
        await expect(prisma.store.updateMany({ data: { whatsappPhone: "0803" } })).rejects.toThrow(
            /Store_whatsapp_e164/,
        );
        await expect(prisma.store.updateMany({ data: { watermarkOpacity: 5 } })).rejects.toThrow(
            /Store_watermark_in_range/,
        );
        await expect(
            prisma.store.updateMany({ data: { trustItems: [{ icon: "TRUCK" }] } }),
        ).rejects.toThrow(/Store_trust_items_three/);
    });
});
