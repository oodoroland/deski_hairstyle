import express, { Router, type RequestHandler } from "express";
import { parseId, parseInput } from "../../lib/parse-input.js";
import {
    createReviewLink,
    getReviewLink,
    linkUploadSignature,
    submitBuyerReview,
} from "./review-link-service.js";
import { buyerReviewSchema, linkSignatureSchema } from "./review-schemas.js";

/** Mounted at /admin/orders: the owner makes the link to send. */
export function createReviewLinkAdminRouter(): Router {
    const router = Router();
    router.post("/:id/review-link", async (req, res) => {
        res.status(201).json(await createReviewLink(parseId(req.params.id)));
    });
    return router;
}

/** Answers about one buyer's link: never kept by a browser or a shared cache. */
const noStore: RequestHandler = (_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
};

/**
 * Mounted at /review-links, before the cookie parser like /public: the buyer
 * has no session, the token in the address is the only key (ADR-027).
 */
export function createReviewLinkRouter(): Router {
    const router = Router();
    router.use(noStore);
    router.use(express.json({ limit: "20kb" }));

    router.get("/:token", async (req, res) => {
        res.json({ link: await getReviewLink(req.params.token) });
    });

    router.post("/:token/upload-signature", async (req, res) => {
        const { purpose } = parseInput(linkSignatureSchema, req.body);
        res.json(await linkUploadSignature(req.params.token, purpose));
    });

    router.post("/:token", async (req, res) => {
        await submitBuyerReview(req.params.token, parseInput(buyerReviewSchema, req.body));
        res.status(201).json({ ok: true });
    });

    return router;
}
