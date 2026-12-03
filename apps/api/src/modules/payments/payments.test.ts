import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../app.js";
import { prisma } from "../../lib/prisma.js";
import { signedInOwner, type OwnerClient } from "../../test/helpers.js";
import { placeOrder, productWithStock } from "../../test/order-fixtures.js";

const app = createApp();
let owner: OwnerClient;
let orderId: string;

// One item at ₦100 x 2: the order total is 20,000 kobo.
beforeEach(async () => {
    owner = await signedInOwner(app);
    const product = await productWithStock(owner, "Bob", [5]);
    const order = await placeOrder(owner, [{ variantId: product.variants[0]!.id, quantity: 2 }]);
    orderId = order.body.order.id;
});

const pay = (method: string, amountKobo: number, note?: string) =>
    owner.post(`/admin/orders/${orderId}/payments`, { method, amountKobo, note });
const confirm = (paymentId: string) =>
    owner.post(`/admin/orders/${orderId}/payments/${paymentId}/confirm`);
const voidIt = (paymentId: string) =>
    owner.post(`/admin/orders/${orderId}/payments/${paymentId}/void`);

describe("order payments", () => {
    it("a new order is unpaid", async () => {
        const res = await owner.get(`/admin/orders/${orderId}`).expect(200);
        expect(res.body.order).toMatchObject({
            paidKobo: 0,
            balanceKobo: 20_000,
            pendingKobo: 0,
            paymentStatus: "UNPAID",
            payments: [],
        });
    });

    it("part payments in cash and POS reach PAID", async () => {
        const first = await pay("CASH", 5_000, "Deposit").expect(201);
        expect(first.body.order).toMatchObject({
            paidKobo: 5_000,
            balanceKobo: 15_000,
            paymentStatus: "PARTIALLY_PAID",
        });
        expect(first.body.order.payments[0]).toMatchObject({
            method: "CASH",
            status: "CONFIRMED",
            amountKobo: 5_000,
            note: "Deposit",
        });
        expect(first.body.order.payments[0].confirmedAt).not.toBeNull();

        const second = await pay("POS", 15_000).expect(201);
        expect(second.body.order).toMatchObject({ paidKobo: 20_000, paymentStatus: "PAID" });
    });

    it("a transfer counts only once confirmed, and only once however often it is confirmed", async () => {
        const recorded = await pay("BANK_TRANSFER", 20_000).expect(201);
        expect(recorded.body.order).toMatchObject({
            paidKobo: 0,
            pendingKobo: 20_000,
            paymentStatus: "UNPAID",
        });
        const paymentId = recorded.body.order.payments[0].id;

        const results = await Promise.all([
            confirm(paymentId),
            confirm(paymentId),
            confirm(paymentId),
        ]);
        expect(results.map((r) => r.status)).toEqual([200, 200, 200]);
        const order = await owner.get(`/admin/orders/${orderId}`).expect(200);
        expect(order.body.order).toMatchObject({
            paidKobo: 20_000,
            pendingKobo: 0,
            paymentStatus: "PAID",
        });
    });

    it("refuses more than the total, counting transfers still waiting", async () => {
        await pay("BANK_TRANSFER", 15_000).expect(201);
        const over = await pay("CASH", 5_001).expect(409);
        expect(over.body.error.message).toBe(
            "That is more than the ₦50 left to pay on order DH-0001.",
        );
        await pay("CASH", 5_000).expect(201);
        const full = await pay("CASH", 1).expect(409);
        expect(full.body.error.message).toBe("Order DH-0001 is already fully paid.");
    });

    it("simultaneous payments can never add up to more than the total", async () => {
        const results = await Promise.all(Array.from({ length: 5 }, () => pay("CASH", 8_000)));
        expect(results.filter((r) => r.status === 201)).toHaveLength(2);
        expect(results.filter((r) => r.status === 409)).toHaveLength(3);
        const order = await owner.get(`/admin/orders/${orderId}`).expect(200);
        expect(order.body.order).toMatchObject({
            paidKobo: 16_000,
            paymentStatus: "PARTIALLY_PAID",
        });
    });

    it("voiding a mistake keeps it in the history and frees the balance", async () => {
        const recorded = await pay("CASH", 20_000).expect(201);
        const paymentId = recorded.body.order.payments[0].id;
        const voided = await voidIt(paymentId).expect(200);
        expect(voided.body.order).toMatchObject({ paidKobo: 0, paymentStatus: "UNPAID" });
        expect(voided.body.order.payments[0]).toMatchObject({ status: "VOIDED" });
        expect(voided.body.order.payments[0].voidedAt).not.toBeNull();

        await voidIt(paymentId).expect(200);
        const again = await confirm(paymentId).expect(409);
        expect(again.body.error.message).toBe("This payment was removed and cannot be confirmed.");
        await pay("CASH", 20_000).expect(201);
    });

    it("a cancelled order takes no new payments; a completed one still can", async () => {
        await owner.post(`/admin/orders/${orderId}/complete`).expect(200);
        await pay("CASH", 1_000).expect(201);

        const product = await productWithStock(owner, "Wig", [1]);
        const other = await placeOrder(owner, [
            { variantId: product.variants[0]!.id, quantity: 1 },
        ]);
        await owner.post(`/admin/orders/${other.body.order.id}/cancel`).expect(200);
        const res = await owner
            .post(`/admin/orders/${other.body.order.id}/payments`, {
                method: "CASH",
                amountKobo: 100,
            })
            .expect(409);
        expect(res.body.error.message).toBe("Order DH-0002 is cancelled and cannot take payments.");
    });

    it("validates input and unknown ids", async () => {
        const bad = await pay("CHEQUE", 0).expect(400);
        expect(Object.keys(bad.body.error.fields)).toEqual(["method", "amountKobo"]);
        await owner
            .post("/admin/orders/00000000-0000-4000-8000-000000000000/payments", {
                method: "CASH",
                amountKobo: 100,
            })
            .expect(404);
        await confirm("00000000-0000-4000-8000-000000000000").expect(404);
        await voidIt("not-a-uuid").expect(404);
    });

    it("filters the order list by payment status", async () => {
        await pay("CASH", 1_000).expect(201);
        const part = await owner.get("/admin/orders?paymentStatus=PARTIALLY_PAID").expect(200);
        expect(part.body.items).toHaveLength(1);
        expect(part.body.items[0]).toMatchObject({
            paymentStatus: "PARTIALLY_PAID",
            paidKobo: 1_000,
        });
        const paid = await owner.get("/admin/orders?paymentStatus=PAID").expect(200);
        expect(paid.body.items).toHaveLength(0);
    });

    it("backs the rules with database constraints", async () => {
        await expect(
            prisma.order.update({ where: { id: orderId }, data: { paidKobo: 20_001 } }),
        ).rejects.toThrow(/Order_paid_within_total/);
        await expect(
            prisma.order.update({ where: { id: orderId }, data: { paymentStatus: "PAID" } }),
        ).rejects.toThrow(/Order_payment_status_matches/);
        await expect(
            prisma.payment.create({
                data: {
                    orderId,
                    method: "CASH",
                    status: "CONFIRMED",
                    amountKobo: 0,
                    confirmedAt: new Date(),
                },
            }),
        ).rejects.toThrow(/Payment_amount_positive/);
        await expect(
            prisma.payment.create({
                data: { orderId, method: "CASH", status: "CONFIRMED", amountKobo: 100 },
            }),
        ).rejects.toThrow(/Payment_status_dates/);
    });
});
