import { Router, type RequestHandler } from "express";
import { z } from "zod";
import { errors } from "../../lib/errors.js";
import { parseInput } from "../../lib/parse-input.js";
import { MAX_PUBLIC_REVIEWS, listPublicReviews } from "../reviews/public-review-service.js";
import { getBagItems, getShopInfo, getStyle } from "./storefront-service.js";
import { COLLECTIONS, LOOK_SLUGS, listStyles } from "./style-list-service.js";

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const isSlug = (value: string) => SLUG.test(value) && value.length <= 80;
const MAX_BAG_ITEMS = 20;
/** The web keeps at most this many saved styles (saved-store.ts). */
const MAX_SAVED_STYLES = 50;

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

/** The home row asks for a handful, the reviews page for all it can show. */
const reviewsQuerySchema = z.object({
    limit: z.coerce
        .number("Give a number.")
        .int("Give a whole number.")
        .min(1, "At least 1.")
        .max(MAX_PUBLIC_REVIEWS, `At most ${MAX_PUBLIC_REVIEWS}.`)
        .default(12),
});

/** Customers wearing a style, shown on its page. */
const STYLE_REVIEWS = 6;

const listQuerySchema = z
    .object({
        collection: z.enum(COLLECTIONS, "Choose a known collection.").optional(),
        category: z.string().refine(isSlug, "Give a category slug.").optional(),
        look: z.enum(LOOK_SLUGS, "Choose a known look.").optional(),
        /** The shopper's saved styles, to show them with today's price and stock. */
        slugs: z
            .string()
            .transform((value) => [...new Set(value.split(",").filter(Boolean))])
            .pipe(
                z
                    .array(z.string().refine(isSlug, "Each must be a style slug."))
                    .min(1, "Give at least one style slug.")
                    .max(MAX_SAVED_STYLES, `At most ${MAX_SAVED_STYLES} styles.`),
            )
            .optional(),
    })
    .refine(
        (query) =>
            [query.collection, query.category, query.look, query.slugs].filter(Boolean).length <=
            1,
        "Filter by one thing at a time.",
    );

/**
 * Every visitor gets the same answers. Browsers may store them but must check
 * with the API before each use (`no-cache`); Express's ETag makes an unchanged
 * answer a short 304. So a shopper never sees an older copy than the web
 * server's, which is cleared whenever the owner changes something
 * (lib/shop-cache.ts). Only for routes that answer the same to everyone: never
 * anything personal.
 */
const publicCache: RequestHandler = (_req, res, next) => {
    res.set("Cache-Control", "public, no-cache");
    next();
};

/** The public shop API: read-only, no session (app.ts mounts it before the cookie parser). */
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
        const [style, reviews] = await Promise.all([
            getStyle(slug),
            listPublicReviews({ limit: STYLE_REVIEWS, styleSlug: slug }),
        ]);
        res.json({ style: { ...style, reviews } });
    });

    router.get("/reviews", async (req, res) => {
        const { limit } = parseInput(reviewsQuerySchema, req.query);
        res.json({ reviews: await listPublicReviews({ limit }) });
    });

    router.get("/bag", async (req, res) => {
        const { ids } = parseInput(bagQuerySchema, req.query);
        res.json({ items: await getBagItems(ids) });
    });

    return router;
}
