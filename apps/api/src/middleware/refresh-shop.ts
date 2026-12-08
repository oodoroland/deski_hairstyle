import type { RequestHandler } from "express";
import { refreshShop } from "../lib/shop-cache.js";

const READS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * After the owner changes anything (a product, price, stock, photo, category,
 * setting, order or review), the shop's cache is cleared once the answer is
 * sent. One rule for every admin route, so a new feature cannot forget it;
 * a change the shop does not show only costs one extra cache refresh.
 */
export const refreshShopAfterChange: RequestHandler = (req, res, next) => {
    if (!READS.has(req.method)) {
        res.on("finish", () => {
            if (res.statusCode < 400) void refreshShop();
        });
    }
    next();
};
