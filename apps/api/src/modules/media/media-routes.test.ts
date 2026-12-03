import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../../app.js";
import { signParams } from "../../lib/cloudinary.js";
import { signedInOwner, type OwnerClient } from "../../test/helpers.js";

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

beforeEach(async () => {
    owner = await signedInOwner(app);
});

/** What Cloudinary would answer after an upload, signed with our secret. */
const uploaded = (publicId: string, version = 1712345678) => ({
    publicId,
    version,
    signature: signParams({ public_id: publicId, version }, SECRET),
});

describe("uploads", () => {
    it("signs a logo upload for its folder and formats only", async () => {
        const res = await owner
            .post("/admin/media/upload-signature", { purpose: "logo" })
            .expect(200);
        const { uploadUrl, params } = res.body;
        expect(uploadUrl).toBe("https://api.cloudinary.com/v1_1/deski-test/image/upload");
        expect(params).toMatchObject({
            folder: "deski/brand",
            allowed_formats: "png,jpg,jpeg,webp",
            api_key: "123456789012345",
        });
        const { api_key: _key, signature, ...signed } = params;
        expect(signature).toBe(signParams(signed, SECRET));
        expect(JSON.stringify(res.body)).not.toContain(SECRET);
    });

    it("rejects unknown purposes", async () => {
        await owner.post("/admin/media/upload-signature", { purpose: "anything" }).expect(400);
    });

    it("sets the logo from a verified upload, and removes it", async () => {
        const res = await owner
            .put("/admin/settings/logo", uploaded("deski/brand/abc123"))
            .expect(200);
        expect(res.body.settings).toMatchObject({
            logoPublicId: "deski/brand/abc123",
            logoUrl:
                "https://res.cloudinary.com/deski-test/image/upload/c_limit,w_600,f_auto,q_auto/deski/brand/abc123",
            uploadsEnabled: true,
        });

        // Replacing deletes the old file; so does removing.
        await owner.put("/admin/settings/logo", uploaded("deski/brand/def456")).expect(200);
        expect(admin.destroyResource).toHaveBeenCalledWith("image", "deski/brand/abc123", "upload");
        const removed = await owner.delete("/admin/settings/logo").expect(200);
        expect(removed.body.settings).toMatchObject({ logoPublicId: null, logoUrl: null });
        expect(admin.destroyResource).toHaveBeenCalledWith("image", "deski/brand/def456", "upload");
    });

    it("refuses uploads it cannot verify or that landed elsewhere", async () => {
        const forged = { ...uploaded("deski/brand/abc123"), signature: "0".repeat(40) };
        const res = await owner.put("/admin/settings/logo", forged).expect(400);
        expect(res.body.error.fields.upload).toMatch(/could not be verified/);
        await owner.put("/admin/settings/logo", uploaded("someone/else/abc123")).expect(400);
        const settings = await owner.get("/admin/settings").expect(200);
        expect(settings.body.settings.logoPublicId).toBeNull();
    });
});
