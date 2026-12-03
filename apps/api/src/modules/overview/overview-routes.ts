import { Router } from "express";
import { getOverview } from "./overview-service.js";

export function createOverviewRouter(): Router {
    const router = Router();
    router.get("/", async (_req, res) => {
        res.json(await getOverview());
    });
    return router;
}
