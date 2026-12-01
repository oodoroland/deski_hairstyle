import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../app.js";
import { prisma } from "../../lib/prisma.js";
import { signedInOwner, type OwnerClient } from "../../test/helpers.js";
import { customer, placeOrder, productWithStock } from "../../test/order-fixtures.js";

const app = createApp();
let owner: OwnerClient;

beforeEach(async () => {
    owner = await signedInOwner(app);
});

const stockOf = (id: string) =>
    prisma.productVariant.findUniqueOrThrow({
        where: { id },
        select: { onHand: true, reserved: true },
    });

describe("recording an order", () => {
    it("prices it from the database, copies the details and holds the stock", async () => {
        const product = await productWithStock(owner, "Bone Straight", [5, 5], 2_500_000);
        const [short, long] = product.variants.map((v) => v.id);
        const res = await placeOrder(owner, [{ variantId: long!, quantity: 2 }], {
            deliveryMethod: "DELIVERY",
            deliveryAddress: "12 Admiralty Way, Lekki",
            discountKobo: 500_000,
            deliveryFeeKobo: 300_000,
            note: "Deliver after 4pm",
        }).expect(201);

        expect(res.body.order).toMatchObject({
            number: "DH-0001",
            source: "WHATSAPP",
            status: "PENDING",
            customerName: "Ada Obi",
            customerPhone: "+2348031234567",
            deliveryMethod: "DELIVERY",
            deliveryAddress: "12 Admiralty Way, Lekki",
            subtotalKobo: 5_000_000,
            discountKobo: 500_000,
            deliveryFeeKobo: 300_000,
            totalKobo: 4_800_000,
            note: "Deliver after 4pm",
            items: [
                {
                    variantId: long,
                    productId: product.id,
                    productName: "Bone Straight",
                    variantLabel: "Length: 2",
                    unitPriceKobo: 2_500_000,
                    quantity: 2,
                    lineTotalKobo: 5_000_000,
                },
            ],
        });
        expect(await stockOf(long!)).toEqual({ onHand: 5, reserved: 2 });
        expect(await stockOf(short!)).toEqual({ onHand: 5, reserved: 0 });

        const stock = await owner.get("/admin/inventory?q=Bone").expect(200);
        const row = stock.body.items.find((i: { variantId: string }) => i.variantId === long);
        expect(row).toMatchObject({ onHand: 5, reserved: 2, available: 3 });
    });

    it("never sells more than is on the shelf, even all at once", async () => {
        const product = await productWithStock(owner, "Pixie", [5]);
        const variantId = product.variants[0]!.id;
        const results = await Promise.all(
            Array.from({ length: 20 }, () => placeOrder(owner, [{ variantId, quantity: 1 }])),
        );
        const statuses = results.map((r) => r.status);
        expect(statuses.filter((s) => s === 201)).toHaveLength(5);
        expect(statuses.filter((s) => s === 409)).toHaveLength(15);
        expect(await stockOf(variantId)).toEqual({ onHand: 5, reserved: 5 });
        expect(await prisma.order.count()).toBe(5);
    });

    it("saves nothing when one item is short", async () => {
        const product = await productWithStock(owner, "Bob", [5, 1]);
        const [plenty, scarce] = product.variants.map((v) => v.id);
        const res = await placeOrder(owner, [
            { variantId: plenty!, quantity: 2 },
            { variantId: scarce!, quantity: 2 },
        ]).expect(409);
        expect(res.body.error.message).toBe("Not enough stock for Bob (Length: 2): 1 available.");
        expect(await stockOf(plenty!)).toEqual({ onHand: 5, reserved: 0 });
        expect(await prisma.order.count()).toBe(0);
        expect(await prisma.customer.count()).toBe(0);
    });

    it("keeps the price it was sold at when the product changes later", async () => {
        const product = await productWithStock(owner, "Bob", [3], 10_000);
        const variantId = product.variants[0]!.id;
        const order = await placeOrder(owner, [{ variantId, quantity: 1 }]).expect(201);
        await owner
            .patch(`/admin/products/${product.id}/variants/${variantId}`, { priceKobo: 99_000 })
            .expect(200);
        await owner.patch(`/admin/products/${product.id}`, { name: "Renamed" }).expect(200);

        const again = await owner.get(`/admin/orders/${order.body.order.id}`).expect(200);
        expect(again.body.order).toMatchObject({ subtotalKobo: 10_000, totalKobo: 10_000 });
        expect(again.body.order.items[0]).toMatchObject({
            productName: "Bob",
            unitPriceKobo: 10_000,
        });
    });

    it("finds the customer by phone however it is typed", async () => {
        const product = await productWithStock(owner, "Bob", [5]);
        const variantId = product.variants[0]!.id;
        await placeOrder(owner, [{ variantId, quantity: 1 }]).expect(201);
        await owner
            .post("/admin/orders", {
                customer: { name: "Ada O.", phone: "+234 803 123 4567", email: "ADA@x.ng" },
                source: "INSTAGRAM",
                deliveryMethod: "DELIVERY",
                deliveryAddress: "5 Bode Thomas, Surulere",
                items: [{ variantId, quantity: 1 }],
            })
            .expect(201);

        const customers = await owner.get("/admin/customers").expect(200);
        expect(customers.body.items).toEqual([
            expect.objectContaining({
                name: "Ada O.",
                phone: "+2348031234567",
                email: "ada@x.ng",
                address: "5 Bode Thomas, Surulere",
                orderCount: 2,
            }),
        ]);
        const found = await owner.get("/admin/orders?q=0803 123").expect(200);
        expect(found.body.total).toBe(2);
    });

    it("explains what is wrong with a request", async () => {
        const product = await productWithStock(owner, "Bob", [5]);
        const variantId = product.variants[0]!.id;
        const item = { variantId, quantity: 1 };

        const phone = await owner
            .post("/admin/orders", {
                customer: { ...customer, phone: "0803" },
                source: "PHONE",
                items: [item],
            })
            .expect(400);
        expect(phone.body.error.fields["customer.phone"]).toMatch(/0803 123 4567/);
        const twice = await placeOrder(owner, [item, item]).expect(400);
        expect(twice.body.error.fields.items).toMatch(/once/);
        const discount = await placeOrder(owner, [item], { discountKobo: 20_000 }).expect(400);
        expect(discount.body.error.fields.discountKobo).toMatch(/more than the items/);
        const missing = await placeOrder(owner, [
            { variantId: "00000000-0000-4000-8000-000000000000", quantity: 1 },
        ]).expect(400);
        expect(missing.body.error.fields).toHaveProperty("items.0.variantId");
        const address = await placeOrder(owner, [item], { deliveryMethod: "DELIVERY" }).expect(400);
        expect(address.body.error.fields.deliveryAddress).toBe("Enter the delivery address.");
        const pickupFee = await placeOrder(owner, [item], { deliveryFeeKobo: 100 }).expect(400);
        expect(pickupFee.body.error.fields.deliveryFeeKobo).toMatch(/Pickup/);
        await placeOrder(owner, []).expect(400);
        await placeOrder(owner, [{ variantId, quantity: 0 }]).expect(400);
        await owner.post("/admin/orders", { customer, items: [item] }).expect(400);
        // Prices are never accepted from the request.
        await owner
            .post("/admin/orders", {
                customer,
                source: "PHONE",
                items: [{ ...item, unitPriceKobo: 1 }],
            })
            .expect(400);
        expect(await prisma.order.count()).toBe(0);
    });

    it("refuses items that are not on sale", async () => {
        const product = await productWithStock(owner, "Bob", [5, 5]);
        const variantId = product.variants[1]!.id;
        await owner
            .patch(`/admin/products/${product.id}/variants/${variantId}`, { isActive: false })
            .expect(200);
        const res = await placeOrder(owner, [{ variantId, quantity: 1 }]).expect(409);
        expect(res.body.error.message).toMatch(/not on sale/);
    });
});
