import { Router, type RequestHandler } from "express";
import { z } from "zod";
import { errors } from "../../lib/errors.js";
import { parseInput } from "../../lib/parse-input.js";
import { getBagItems, getShopInfo, getStyle } from "./storefront-service.js";
import { COLLECTIONS, LOOK_SLUGS, listStyles } from "./style-list-service.js";

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const isSlug = (value: string) => SLUG.test(value) && value.length <= 80;
const MAX_BAG_ITEMS = 20;

const bagQuerySchema = z.object({
    ids: z
        .string("Give the version ids.")
        .transform((value) => [...new Set(value.split(",").filter(Boolean))])
        .pipe(
            z
                .array(z.uuid("Each id must be a version id."))
                .min(1, "Give at least one version id.")
                .max(MAX_BAG_ITEMS, `At most ${MAX_BAG_ITEMS} versions.`),
        ),
});

const listQuerySchema = z
    .object({
        collection: z.enum(COLLECTIONS, "Choose a known collection.").optional(),
        category: z.string().refine(isSlug, "Give a category slug.").optional(),
        look: z.enum(LOOK_SLUGS, "Choose a known look.").optional(),
    })
    .refine(
        (query) => [query.collection, query.category, query.look].filter(Boolean).length <= 1,
        "Filter by one thing at a time.",
    );

/**
 * Shop pages read the same answers for every visitor: shared caches (the web
 * server, a CDN) may keep them a minute, and serve a stale copy while fetching
 * a new one. A product unpublished by the owner is gone within that minute.
 */
const publicCache: RequestHandler = (_req, res, next) => {
    res.set("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
    next();
};

/** The public shop API: read-only, no session. Mounted at /public. */
export function createStorefrontRouter(): Router {
    const router = Router();
    router.use(publicCache);

    router.get("/shop", async (_req, res) => {
        res.json({ shop: await getShopInfo() });
    });

    router.get("/styles", async (req, res) => {
        const filter = parseInput(listQuerySchema, req.query);
        res.json({ styles: await listStyles(filter) });
    });

    router.get("/styles/:slug", async (req, res) => {
        const slug = req.params.slug;
        if (!isSlug(slug)) throw errors.notFound();
        res.json({ style: await getStyle(slug) });
    });

    router.get("/bag", async (req, res) => {
        const { ids } = parseInput(bagQuerySchema, req.query);
        res.json({ items: await getBagItems(ids) });
    });

    return router;
}
