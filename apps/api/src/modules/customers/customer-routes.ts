import { Router } from "express";
import { parseId, parseInput } from "../../lib/parse-input.js";
import { customerListQuerySchema, customerUpdateSchema } from "./customer-schemas.js";
import { getCustomer, listCustomers, updateCustomer } from "./customer-service.js";

/**
 * Mounted under the authenticated admin router. Customers are created by
 * orders; they are never deleted, because their orders point at them.
 */
export function createCustomerRouter(): Router {
    const router = Router();

    router.get("/", async (req, res) => {
        res.json(await listCustomers(parseInput(customerListQuerySchema, req.query)));
    });

    router.get("/:id", async (req, res) => {
        res.json({ customer: await getCustomer(parseId(req.params.id)) });
    });

    router.patch("/:id", async (req, res) => {
        const id = parseId(req.params.id);
        const input = parseInput(customerUpdateSchema, req.body);
        res.json({ customer: await updateCustomer(id, input) });
    });

    return router;
}
