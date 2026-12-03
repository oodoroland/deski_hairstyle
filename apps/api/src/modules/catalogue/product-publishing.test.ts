import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../app.js";
import { prisma } from "../../lib/prisma.js";
import { signedInOwner, type OwnerClient } from "../../test/helpers.js";

const app = createApp();
let owner: OwnerClient;

const inOneDay = () => new Date(Date.now() + 86_400_000).toISOString();
const create = (body: object) =>
    owner.post("/admin/products", { name: "Bob", variants: [{ priceKobo: 100 }], ...body });

beforeEach(async () => {
    owner = await signedInOwner(app);
});

describe("publishing", () => {
    it("publishes by default, saves drafts, and schedules for a future time", async () => {
        const published = await create({ name: "Now" }).expect(201);
        expect(published.body.product).toMatchObject({ status: "PUBLISHED", publishAt: null });

        const draft = await create({ name: "Later", status: "DRAFT" }).expect(201);
        expect(draft.body.product).toMatchObject({ status: "DRAFT", publishAt: null });

        const when = inOneDay();
        const scheduled = await create({ name: "Friday", publishAt: when }).expect(201);
        expect(scheduled.body.product).toMatchObject({ status: "PUBLISHED", publishAt: when });
    });

    it("rejects a past schedule or a scheduled draft", async () => {
        const past = await create({ publishAt: "2020-01-01T00:00:00Z" }).expect(400);
        expect(past.body.error.fields).toEqual({ publishAt: "Choose a time in the future." });
        await create({ status: "DRAFT", publishAt: inOneDay() }).expect(400);
        await create({ publishAt: "tomorrow" }).expect(400);
    });

    it("clears the schedule when moved to draft, and checks the stored pair", async () => {
        const res = await create({ publishAt: inOneDay() }).expect(201);
        const id = res.body.product.id;

        const draft = await owner.patch(`/admin/products/${id}`, { status: "DRAFT" }).expect(200);
        expect(draft.body.product).toMatchObject({ status: "DRAFT", publishAt: null });

        await owner.patch(`/admin/products/${id}`, { publishAt: inOneDay() }).expect(400);
        const live = await owner
            .patch(`/admin/products/${id}`, { status: "PUBLISHED" })
            .expect(200);
        expect(live.body.product.publishAt).toBeNull();

        await expect(
            prisma.product.update({
                where: { id },
                data: { status: "DRAFT", publishAt: new Date() },
            }),
        ).rejects.toThrow(/Product_publishAt_only_when_published/);
    });
});

describe("looks", () => {
    it("stores the shop sections a style is shown under, each once", async () => {
        const created = await create({ looks: ["GLUELESS", "EVERYDAY"] }).expect(201);
        expect(created.body.product.looks).toEqual(["GLUELESS", "EVERYDAY"]);
        expect((await create({ name: "Plain" }).expect(201)).body.product.looks).toEqual([]);

        const id = created.body.product.id;
        const updated = await owner.patch(`/admin/products/${id}`, { looks: [] }).expect(200);
        expect(updated.body.product.looks).toEqual([]);

        await create({ name: "Twice", looks: ["EVERYDAY", "EVERYDAY"] }).expect(400);
        await create({ name: "Unknown", looks: ["BRIDAL"] }).expect(400);
    });
});

describe("tags and description", () => {
    it("stores tags and suggests them by use, one spelling per tag", async () => {
        await create({ name: "A", tags: ["Lace Front", "HD Lace"] }).expect(201);
        await create({ name: "B", tags: ["lace front"] }).expect(201);
        const res = await owner.get("/admin/products/tags").expect(200);
        expect(res.body.items).toHaveLength(2);
        expect(res.body.items[0].toLowerCase()).toBe("lace front");
        expect(res.body.items[1]).toBe("HD Lace");

        await create({ name: "C", tags: ["x", "X"] }).expect(400);
        await create({ name: "D", tags: Array.from({ length: 21 }, (_, i) => `t${i}`) }).expect(
            400,
        );
    });

    it("sanitises the description and limits its visible length", async () => {
        const res = await create({
            description:
                '<p><strong>Soft</strong><script>alert(1)</script></p><img src=x onerror="x()">',
        }).expect(201);
        expect(res.body.product.description).toBe("<p><strong>Soft</strong></p>");

        const long = await create({
            name: "Long",
            description: `<p>${"a".repeat(1001)}</p>`,
        }).expect(400);
        expect(long.body.error.fields).toEqual({ description: "At most 1000 characters." });
        // Markup does not count towards the limit.
        await create({
            name: "Bold",
            description: `<p><strong>${"a".repeat(1000)}</strong></p>`,
        }).expect(201);
    });
});
