import express, { Router } from "express";
import { cloudinaryConfig, isGenuineNotification } from "../../lib/cloudinary.js";
import { logger } from "../../lib/logger.js";
import { markReviewVideoReady } from "../reviews/review-media-status.js";
import { markReadyIfConverted } from "./product-media-service.js";

/**
 * Mounted at /webhooks, before the browser origin check (ADR-004): these come
 * from servers. Each verifies its sender's signature over the raw body before
 * reading anything in it.
 */
export function createWebhookRouter(): Router {
    const router = Router();

    router.post("/cloudinary", express.raw({ type: "*/*", limit: "100kb" }), async (req, res) => {
        const raw = Buffer.isBuffer(req.body) ? req.body.toString("utf8") : "";
        const { apiSecret } = cloudinaryConfig();
        const genuine = isGenuineNotification(
            raw,
            req.get("X-Cld-Timestamp"),
            req.get("X-Cld-Signature"),
            apiSecret,
        );
        if (!genuine) {
            res.status(401).json({
                error: { code: "INVALID_SIGNATURE", message: "Invalid signature." },
            });
            return;
        }
        const body = JSON.parse(raw) as { notification_type?: string; public_id?: string };
        if (body.public_id) {
            const ready =
                (await markReadyIfConverted(body.public_id)) ||
                (await markReviewVideoReady(body.public_id));
            logger.info({ type: body.notification_type, ready }, "Cloudinary notification");
        }
        // Always 200 for a genuine notification, so Cloudinary does not retry.
        res.json({ ok: true });
    });

    return router;
}
