import { Router } from "express";
import { parseId, parseInput } from "../../lib/parse-input.js";
import { orderCreateSchema, orderListQuerySchema } from "./order-schemas.js";
import { listOrders } from "./order-list-service.js";
import { createOrder, getOrder } from "./order-service.js";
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

    return router;
}
