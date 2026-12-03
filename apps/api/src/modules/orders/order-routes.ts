import { Router } from "express";
import { parseId, parseInput } from "../../lib/parse-input.js";
import { orderCreateSchema, orderListQuerySchema } from "./order-schemas.js";
import { listOrders } from "./order-list-service.js";
import { createOrder, getOrder } from "./order-service.js";
import { paymentCreateSchema } from "../payments/payment-schemas.js";
import { confirmPayment, recordPayment, voidPayment } from "../payments/payment-service.js";
import { cancelOrder, completeOrder } from "./order-status-service.js";

/** Mounted under the authenticated admin router. Orders are never deleted; they are cancelled. */
export function createOrderRouter(): Router {
    const router = Router();

    router.get("/", async (req, res) => {
        res.json(await listOrders(parseInput(orderListQuerySchema, req.query)));
    });

    router.post("/", async (req, res) => {
        const input = parseInput(orderCreateSchema, req.body);
        res.status(201).json({ order: await createOrder(input) });
    });

    router.get("/:id", async (req, res) => {
        res.json({ order: await getOrder(parseId(req.params.id)) });
    });

    router.post("/:id/complete", async (req, res) => {
        res.json({ order: await completeOrder(parseId(req.params.id)) });
    });

    router.post("/:id/cancel", async (req, res) => {
        res.json({ order: await cancelOrder(parseId(req.params.id)) });
    });

    // Payments: each returns the updated order, so the page shows the new balance at once.
    router.post("/:id/payments", async (req, res) => {
        const input = parseInput(paymentCreateSchema, req.body);
        res.status(201).json({ order: await recordPayment(parseId(req.params.id), input) });
    });

    router.post("/:id/payments/:paymentId/confirm", async (req, res) => {
        const ids = [parseId(req.params.id), parseId(req.params.paymentId)] as const;
        res.json({ order: await confirmPayment(...ids) });
    });

    router.post("/:id/payments/:paymentId/void", async (req, res) => {
        const ids = [parseId(req.params.id), parseId(req.params.paymentId)] as const;
        res.json({ order: await voidPayment(...ids) });
    });

    return router;
}
