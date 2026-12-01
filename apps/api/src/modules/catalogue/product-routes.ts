import { Router } from "express";
import { parseId, parseInput } from "../../lib/parse-input.js";
import {
    optionAddSchema,
    productCreateSchema,
    productListQuerySchema,
    productUpdateSchema,
    variantInputSchema,
    variantUpdateSchema,
} from "./catalogue-schemas.js";
import {
    createProduct,
    deleteProduct,
    getProduct,
    listTags,
    updateProduct,
} from "./product-service.js";
import { listProducts, productSummary } from "./product-list-service.js";
import { addOption, addVariant, updateVariant } from "./variant-service.js";

/** Mounted under the authenticated admin router. Variants are never deleted (ADR-018). */
export function createProductRouter(): Router {
    const router = Router();

    router.get("/", async (req, res) => {
        res.json(await listProducts(parseInput(productListQuerySchema, req.query)));
    });

    // Static paths go before "/:id", which would treat them as ids.
    router.get("/tags", async (_req, res) => {
        res.json({ items: await listTags() });
    });

    router.get("/summary", async (_req, res) => {
        res.json(await productSummary());
    });

    router.post("/", async (req, res) => {
        const input = parseInput(productCreateSchema, req.body);
       
        res.status(201).json({ product: await createProduct(input) });
    });

    router.get("/:id", async (req, res) => {
        res.json({ product: await getProduct(parseId(req.params.id)) });
    });

    router.patch("/:id", async (req, res) => {
        const id = parseId(req.params.id);
        const input = parseInput(productUpdateSchema, req.body);
        res.json({ product: await updateProduct(id, input) });
    });

    router.delete("/:id", async (req, res) => {
        await deleteProduct(parseId(req.params.id));
        res.status(204).end();
    });

    // Every existing variant gets the new option's value (ADR-021).
    router.post("/:id/options", async (req, res) => {
        const productId = parseId(req.params.id);
        const input = parseInput(optionAddSchema, req.body);
        res.status(201).json({ product: await addOption(productId, input) });
    });

    router.post("/:id/variants", async (req, res) => {
        const productId = parseId(req.params.id);
        const input = parseInput(variantInputSchema, req.body);
        res.status(201).json({ variant: await addVariant(productId, input) });
    });

    router.patch("/:id/variants/:variantId", async (req, res) => {
        const productId = parseId(req.params.id);
        const variantId = parseId(req.params.variantId);
        const input = parseInput(variantUpdateSchema, req.body);
        res.json({ variant: await updateVariant(productId, variantId, input) });
    });

    return router;
}
