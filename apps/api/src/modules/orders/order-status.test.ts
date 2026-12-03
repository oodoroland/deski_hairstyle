import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../app.js";
import { prisma } from "../../lib/prisma.js";
import { signedInOwner, type OwnerClient } from "../../test/helpers.js";
import { placeOrder, productWithStock } from "../../test/order-fixtures.js";

const app = createApp();
let owner: OwnerClient;
let productId: string;
let variantId: string;
let orderId: string;

beforeEach(async () => {
    owner = await signedInOwner(app);
    const product = await productWithStock(owner, "Bob", [5]);
    productId = product.id;
    variantId = product.variants[0]!.id;
    const order = await placeOrder(owner, [{ variantId, quantity: 2 }]).expect(201);
    orderId = order.body.order.id;
});

const stock = () =>
    prisma.productVariant.findUniqueOrThrow({
        where: { id: variantId },
        select: { onHand: true, reserved: true },
    });
const complete = () => owner.post(`/admin/orders/${orderId}/complete`);
const cancel = () => owner.post(`/admin/orders/${orderId}/cancel`);

describe("completing and cancelling orders", () => {
    it("completing takes the units off the shelf once, recorded as a sale", async () => {
        const results = await Promise.all([complete(), complete(), complete()]);
        expect(results.map((r) => r.status)).toEqual([200, 200, 200]);
        expect(results[0]!.body.order.status).toBe("COMPLETED");
        expect(results[0]!.body.order.completedAt).not.toBeNull();
        expect(await stock()).toEqual({ onHand: 3, reserved: 0 });

        const history = await owner.get(`/admin/inventory/${variantId}/movements`).expect(200);
        expect(history.body.items[0]).toMatchObject({
            delta: -2,
            reason: "SALE",
            note: "Order DH-0001",
            onHandAfter: 3,
        });
        expect(history.body.total).toBe(2); // opening stock + one sale
    });

    it("cancelling releases the held units once", async () => {
        await Promise.all([cancel(), cancel()]);
        expect(await stock()).toEqual({ onHand: 5, reserved: 0 });
        const order = await owner.get(`/admin/orders/${orderId}`).expect(200);
        expect(order.body.order.status).toBe("CANCELLED");
    });

    it("refuses moves that are not allowed", async () => {
        await complete().expect(200);
        const res = await cancel().expect(409);
        expect(res.body.error.message).toBe("Order DH-0001 is completed and cannot be cancelled.");
        expect(await stock()).toEqual({ onHand: 3, reserved: 0 });

        const other = await placeOrder(owner, [{ variantId, quantity: 1 }]).expect(201);
        await owner.post(`/admin/orders/${other.body.order.id}/cancel`).expect(200);
        await owner.post(`/admin/orders/${other.body.order.id}/complete`).expect(409);
        await owner.post("/admin/orders/00000000-0000-4000-8000-000000000000/complete").expect(404);
    });

    it("keeps held units out of adjustments, and products with orders from deletion", async () => {
        const res = await owner
            .post(`/admin/inventory/${variantId}/adjust`, { delta: -4, note: "Recount" })
            .expect(409);
        expect(res.body.error.message).toBe("Not enough stock: 5 on hand, 2 held for orders.");
        await owner
            .post(`/admin/inventory/${variantId}/adjust`, { delta: -3, note: "Recount" })
            .expect(201);

        const deleted = await owner.delete(`/admin/products/${productId}`).expect(409);
        expect(deleted.body.error.message).toMatch(/has orders/);
    });

    it("lists orders newest first, filtered by status", async () => {
        await placeOrder(owner, [{ variantId, quantity: 1 }]).expect(201);
        await complete().expect(200);
        const all = await owner.get("/admin/orders").expect(200);
        expect(all.body.items.map((o: { number: string }) => o.number)).toEqual([
            "DH-0002",
            "DH-0001",
        ]);
        expect(all.body.items[0]).toMatchObject({ itemCount: 1, customerName: "Ada Obi" });
        const done = await owner.get("/admin/orders?status=COMPLETED").expect(200);
        expect(done.body.items.map((o: { number: string }) => o.number)).toEqual(["DH-0001"]);
        await owner.get("/admin/orders?status=LOST").expect(400);
    });

    it("backs the rules with database constraints", async () => {
        await expect(
            prisma.order.update({ where: { id: orderId }, data: { totalKobo: 1 } }),
        ).rejects.toThrow(/Order_total_adds_up/);
        await expect(
            prisma.order.update({ where: { id: orderId }, data: { status: "COMPLETED" } }),
        ).rejects.toThrow(/Order_status_dates_match/);
        await expect(
            prisma.productVariant.update({ where: { id: variantId }, data: { reserved: 6 } }),
        ).rejects.toThrow(/ProductVariant_reserved_within_onHand/);
        await expect(
            prisma.inventoryMovement.create({
                data: { variantId, delta: -1, reason: "SALE", onHandAfter: 4 },
            }),
        ).rejects.toThrow(/InventoryMovement_sale_has_order/);
        await expect(
            prisma.order.update({ where: { id: orderId }, data: { deliveryAddress: "Lekki" } }),
        ).rejects.toThrow(/Order_delivery_details_match_method/);
        await expect(
            prisma.customer.update({ where: { phone: "+2348031234567" }, data: { phone: "0803" } }),
        ).rejects.toThrow(/Customer_phone_e164/);
    });
});
