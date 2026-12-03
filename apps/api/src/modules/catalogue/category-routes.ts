import { Router } from "express";
import { parseId, parseInput } from "../../lib/parse-input.js";
import { categoryInputSchema } from "./catalogue-schemas.js";
import {
    createCategory,
    deleteCategory,
    listCategories,
    renameCategory,
} from "./category-service.js";

/** Mounted under the authenticated admin router. */
export function createCategoryRouter(): Router {
    const router = Router();

    router.get("/", async (_req, res) => {
        res.json({ items: await listCategories() });
    });

    router.post("/", async (req, res) => {
        const input = parseInput(categoryInputSchema, req.body);
        res.status(201).json({ category: await createCategory(input) });
    });

    router.patch("/:id", async (req, res) => {
        const id = parseId(req.params.id);
        const input = parseInput(categoryInputSchema, req.body);
        res.json({ category: await renameCategory(id, input) });
    });

    router.delete("/:id", async (req, res) => {
        await deleteCategory(parseId(req.params.id));
        res.status(204).end();
    });

    return router;
}
