import { Router } from "express";
import { requireAuth } from "../auth/auth-middleware.js";
import { createCategoryRouter } from "../catalogue/category-routes.js";
import { createProductRouter } from "../catalogue/product-routes.js";
import { createInventoryRouter } from "../inventory/inventory-routes.js";

/** Owner dashboard API. Authentication is applied once, here (docs/plan.md). */
export function createAdminRouter(): Router {
    const router = Router();
    router.use(requireAuth);
    router.use("/categories", createCategoryRouter());
    router.use("/products", createProductRouter());
    router.use("/inventory", createInventoryRouter());
    return router;
}
