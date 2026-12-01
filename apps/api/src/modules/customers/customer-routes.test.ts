import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../app.js";
import { signedInOwner, type OwnerClient } from "../../test/helpers.js";
import { productWithStock } from "../../test/order-fixtures.js";

const app = createApp();
let owner: OwnerClient;
let variantId: string;

beforeEach(async () => {
    owner = await signedInOwner(app);
    const product = await productWithStock(owner, "Bob", [100], 1_000_000);
    variantId = product.variants[0]!.id;
});

async function order(name: string, phone: string, quantity = 1) {
    const res = await owner
        .post("/admin/orders", {
            customer: { name, phone },
            source: "WHATSAPP",
            items: [{ variantId, quantity }],
        })
        .expect(201);
    return res.body.order.id as string;
}
const complete = (id: string) => owner.post(`/admin/orders/${id}/complete`).expect(200);
const cancel = (id: string) => owner.post(`/admin/orders/${id}/cancel`).expect(200);
const byName = (items: { name: string }[], name: string) => items.find((c) => c.name === name)!;

describe("customers", () => {
    it("does not count cancelled orders, and counts only completed ones as spent", async () => {
        await complete(await order("Ada", "08031111111", 2));
        await order("Ada", "08031111111"); // pending: an order, not yet spent
        await cancel(await order("Ada", "08031111111", 5));

        const res = await owner.get("/admin/customers").expect(200);
        expect(byName(res.body.items, "Ada")).toMatchObject({
            orderCount: 2,
            cancelledCount: 1,
            totalSpentKobo: 2_000_000,
            isRepeat: true,
            isVip: false,
        });
    });

    it("marks big spenders as VIP and sorts by any column", async () => {
        await complete(await order("Bisi", "08032222222", 20)); // 20 x ₦10,000 = ₦200,000
        await complete(await order("Chi", "08033333333", 1));
        await order("Chi", "08033333333");

        // ₦2,000,000 spent makes a VIP: two ₦1,000,000 wigs.
        const lux = await productWithStock(owner, "Lux", [5], 100_000_000);
        const big = await owner
            .post("/admin/orders", {
                customer: { name: "Funmi", phone: "08036666666" },
                source: "INSTAGRAM",
                items: [{ variantId: lux.variants[0]!.id, quantity: 2 }],
            })
            .expect(201);
        await complete(big.body.order.id);

        const spent = await owner.get("/admin/customers?sort=spent&dir=desc").expect(200);
        expect(spent.body.items.map((c: { name: string }) => c.name)).toEqual([
            "Funmi",
            "Bisi",
            "Chi",
        ]);
        expect(spent.body.items[0]).toMatchObject({ isVip: true, isRepeat: false });
        expect(spent.body.items[1]).toMatchObject({ isVip: false });
        const orders = await owner.get("/admin/customers?sort=orders&dir=desc").expect(200);
        expect(orders.body.items[0]).toMatchObject({ name: "Chi", orderCount: 2, isRepeat: true });
        const names = await owner.get("/admin/customers?sort=name&dir=asc").expect(200);
        expect(names.body.items.map((c: { name: string }) => c.name)).toEqual([
            "Bisi",
            "Chi",
            "Funmi",
        ]);
        await owner.get("/admin/customers?sort=phone").expect(400);
    });

    it("shows one customer and their orders, and saves corrections", async () => {
        const first = await order("Dayo", "08034444444");
        await order("Eki", "08035555555");
        const list = await owner.get("/admin/customers?q=Dayo").expect(200);
        const id = list.body.items[0].id;

        const one = await owner.get(`/admin/customers/${id}`).expect(200);
        expect(one.body.customer).toMatchObject({ name: "Dayo", orderCount: 1 });
        const orders = await owner.get(`/admin/orders?customerId=${id}`).expect(200);
        expect(orders.body.items.map((o: { id: string }) => o.id)).toEqual([first]);

        const saved = await owner
            .patch(`/admin/customers/${id}`, {
                name: "Dayo Ade",
                email: "DAYO@x.ng",
                address: "3 Allen Avenue, Ikeja",
            })
            .expect(200);
        expect(saved.body.customer).toMatchObject({
            name: "Dayo Ade",
            email: "dayo@x.ng",
            address: "3 Allen Avenue, Ikeja",
        });
        // The order keeps the name it was placed with.
        const placed = await owner.get(`/admin/orders/${first}`).expect(200);
        expect(placed.body.order.customerName).toBe("Dayo");

        const taken = await owner
            .patch(`/admin/customers/${id}`, { phone: "0803 555 5555" })
            .expect(400);
        expect(taken.body.error.fields.phone).toMatch(/Another customer/);
        await owner.patch(`/admin/customers/${id}`, { phone: "0803" }).expect(400);
        await owner.get("/admin/customers/00000000-0000-4000-8000-000000000000").expect(404);
    });
});
