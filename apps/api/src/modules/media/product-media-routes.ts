import { Router } from "express";
import { parseId, parseInput } from "../../lib/parse-input.js";
import { mediaAttachSchema, mediaLabelSchema, mediaOrderSchema } from "./product-media-schemas.js";
import { getShareKit } from "./share-service.js";
import {
    attachMedia,
    deleteMedia,
    listMedia,
    reorderMedia,
    setLabel,
} from "./product-media-service.js";

/** Mounted at /admin/products. Every change returns the product's media, in order. */
export function createProductMediaRouter(): Router {
    const router = Router();

    router.get("/:id/share", async (req, res) => {
        res.json(await getShareKit(parseId(req.params.id)));
    });

    router.get("/:id/media", async (req, res) => {
        res.json({ media: await listMedia(parseId(req.params.id)) });
    });

    router.post("/:id/media", async (req, res) => {
        const input = parseInput(mediaAttachSchema, req.body);
        res.status(201).json({ media: await attachMedia(parseId(req.params.id), input) });
    });

    router.put("/:id/media/order", async (req, res) => {
        const { ids } = parseInput(mediaOrderSchema, req.body);
        res.json({ media: await reorderMedia(parseId(req.params.id), ids) });
    });

    router.patch("/:id/media/:mediaId", async (req, res) => {
        const { label } = parseInput(mediaLabelSchema, req.body);
        const ids = [parseId(req.params.id), parseId(req.params.mediaId)] as const;
        res.json({ media: await setLabel(...ids, label) });
    });

    router.delete("/:id/media/:mediaId", async (req, res) => {
        const ids = [parseId(req.params.id), parseId(req.params.mediaId)] as const;
        res.json({ media: await deleteMedia(...ids) });
    });

    return router;
}
