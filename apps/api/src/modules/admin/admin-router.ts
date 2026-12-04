import { Router } from "express";
import { requireAuth } from "../auth/auth-middleware.js";
import { createCategoryRouter } from "../catalogue/category-routes.js";
import { createProductRouter } from "../catalogue/product-routes.js";
import { createCustomerRouter } from "../customers/customer-routes.js";
import { createInventoryRouter } from "../inventory/inventory-routes.js";
import { createMediaRouter } from "../media/media-routes.js";
import { createProductMediaRouter } from "../media/product-media-routes.js";
import { createOrderRouter } from "../orders/order-routes.js";
import { createOverviewRouter } from "../overview/overview-routes.js";
import { createReviewLinkAdminRouter } from "../reviews/review-link-routes.js";
import { createReviewRouter } from "../reviews/review-routes.js";
import { createSettingsRouter } from "../settings/settings-routes.js";

/** Owner dashboard API. Authentication is applied once, here (docs/plan.md). */
export function createAdminRouter(): Router {
    const router = Router();
    router.use(requireAuth);
    router.use("/categories", createCategoryRouter());
    router.use("/products", createProductRouter());
    router.use("/products", createProductMediaRouter());
    router.use("/inventory", createInventoryRouter());
    router.use("/orders", createOrderRouter());
    router.use("/orders", createReviewLinkAdminRouter());
    router.use("/customers", createCustomerRouter());
    router.use("/overview", createOverviewRouter());
    router.use("/reviews", createReviewRouter());
    router.use("/settings", createSettingsRouter());
    router.use("/media", createMediaRouter());
    return router;
}
