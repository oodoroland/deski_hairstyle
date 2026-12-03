import { Router } from "express";
import { parseId, parseInput } from "../../lib/parse-input.js";
import {
    adjustSchema,
    movementListQuerySchema,
    restockSchema,
    stockListQuerySchema,
} from "./inventory-schemas.js";
import { adjust, listMovements, listStock, restock } from "./inventory-service.js";

/** Mounted under the authenticated admin router. History is append-only: no edits or deletes. */
export function createInventoryRouter(): Router {
    const router = Router();

    router.get("/", async (req, res) => {
        res.json(await listStock(parseInput(stockListQuerySchema, req.query)));
    });

    router.get("/:variantId/movements", async (req, res) => {
        const variantId = parseId(req.params.variantId);
        res.json(await listMovements(variantId, parseInput(movementListQuerySchema, req.query)));
    });

    router.post("/:variantId/restock", async (req, res) => {
        const variantId = parseId(req.params.variantId);
        res.status(201).json(await restock(variantId, parseInput(restockSchema, req.body)));
    });

    router.post("/:variantId/adjust", async (req, res) => {
        const variantId = parseId(req.params.variantId);
        res.status(201).json(await adjust(variantId, parseInput(adjustSchema, req.body)));
    });

    return router;
}
