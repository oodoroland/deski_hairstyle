import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../app.js";
import { refreshShop } from "../lib/shop-cache.js";
import { signedInOwner, type OwnerClient } from "../test/helpers.js";

vi.mock("../lib/shop-cache.js", () => ({ refreshShop: vi.fn(async () => {}) }));

const app = createApp();
let owner: OwnerClient;

beforeEach(async () => {
    owner = await signedInOwner(app);
    vi.mocked(refreshShop).mockClear();
});

describe("refreshShopAfterChange", () => {
    it("clears the shop's cache after an admin change", async () => {
        await owner.post("/admin/categories", { name: "Bob" }).expect(201);
        expect(refreshShop).toHaveBeenCalledTimes(1);
    });

    it("leaves it alone for reads and refused changes", async () => {
        await owner.get("/admin/categories").expect(200);
        await owner.post("/admin/categories", { name: "" }).expect(400);
        expect(refreshShop).not.toHaveBeenCalled();
    });
});
