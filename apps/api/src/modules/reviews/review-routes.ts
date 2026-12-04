import { Router } from "express";
import { parseId, parseInput } from "../../lib/parse-input.js";
import { ownerReviewSchema, reviewListQuerySchema } from "./review-schemas.js";
import { createOwnerReview, deleteReview, listReviews, setApproved } from "./review-service.js";

/** Mounted at /admin/reviews (ADR-027). */
export function createReviewRouter(): Router {
    const router = Router();

    router.get("/", async (req, res) => {
        const { status } = parseInput(reviewListQuerySchema, req.query);
        res.json({ reviews: await listReviews(status) });
    });

    router.post("/", async (req, res) => {
        const input = parseInput(ownerReviewSchema, req.body);
        res.status(201).json({ review: await createOwnerReview(input) });
    });

    router.post("/:id/approve", async (req, res) => {
        res.json({ review: await setApproved(parseId(req.params.id), true) });
    });

    router.post("/:id/unapprove", async (req, res) => {
        res.json({ review: await setApproved(parseId(req.params.id), false) });
    });

    router.delete("/:id", async (req, res) => {
        await deleteReview(parseId(req.params.id));
        res.status(204).end();
    });

    return router;
}
