import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../app.js";
import { prisma } from "../../lib/prisma.js";
import { signedInOwner, type OwnerClient } from "../../test/helpers.js";
import { placeOrder, productWithStock } from "../../test/order-fixtures.js";
import { getOverview } from "./overview-service.js";

const app = createApp();
let owner: OwnerClient;
let variantId: string;

beforeEach(async () => {
    owner = await signedInOwner(app);
    // ₦100 each; 10 in stock so it is not low until orders take it.
    const product = await productWithStock(owner, "Bob", [10]);
    variantId = product.variants[0]!.id;
});

const order = async (quantity: number) =>
    (await placeOrder(owner, [{ variantId, quantity }]).expect(201)).body.order.id as string;

describe("overview", () => {
    it("adds up sales, money owed and transfers waiting, leaving cancelled orders out", async () => {
        const paid = await order(1);
        const part = await order(2);
        const cancelled = await order(1);
        await owner
            .post(`/admin/orders/${paid}/payments`, { method: "CASH", amountKobo: 10_000 })
            .expect(201);
        await owner.post(`/admin/orders/${paid}/complete`).expect(200);
        await owner
            .post(`/admin/orders/${part}/payments`, { method: "BANK_TRANSFER", amountKobo: 5_000 })
            .expect(201);
        await owner.post(`/admin/orders/${cancelled}/cancel`).expect(200);

        const res = await owner.get("/admin/overview").expect(200);
        expect(res.body).toMatchObject({
            today: { orderCount: 2, salesKobo: 30_000 },
            month: { orderCount: 2, salesKobo: 30_000 },
            owed: { orderCount: 1, amountKobo: 20_000 },
            pendingTransfers: { count: 1, amountKobo: 5_000 },
            pendingOrders: 1,
        });
        expect(res.body.recentOrders.map((o: { number: string }) => o.number)).toEqual([
            "DH-0003",
            "DH-0002",
            "DH-0001",
        ]);
        expect(res.body.recentOrders[2]).toMatchObject({
            status: "COMPLETED",
            paymentStatus: "PAID",
        });
    });

    it("counts today and this month in Lagos time", async () => {
        const id = await order(1);
        // Recorded at 23:30 UTC on 30 Nov: already 1 Dec in Lagos.
        await prisma.order.update({
            where: { id },
            data: { createdAt: new Date("2026-11-30T23:30:00Z") },
        });
        const sameDay = await getOverview(new Date("2026-12-01T10:00:00Z"));
        expect(sameDay.today.orderCount).toBe(1);
        const nextDay = await getOverview(new Date("2026-12-02T10:00:00Z"));
        expect(nextDay.today.orderCount).toBe(0);
        expect(nextDay.month.orderCount).toBe(1);
        const nextMonth = await getOverview(new Date("2027-01-01T10:00:00Z"));
        expect(nextMonth.month.orderCount).toBe(0);
    });

    it("lists low stock", async () => {
        await prisma.productVariant.update({ where: { id: variantId }, data: { onHand: 2 } });
        const res = await owner.get("/admin/overview").expect(200);
        expect(res.body.lowStock).toMatchObject({ total: 1, threshold: 3 });
        expect(res.body.lowStock.items[0]).toMatchObject({ productName: "Bob", onHand: 2 });
    });

    it("needs a signed-in owner", async () => {
        const { default: request } = await import("supertest");
        await request(app).get("/admin/overview").expect(401);
    });
});
