import { cache } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { env } from "@/lib/env";
import { serverEnv } from "@/lib/server-env";
import { z } from "zod";
import {
    reviewsResponseSchema,
    shopSchema,
    styleResponseSchema,
    stylesResponseSchema,
} from "./shop-schemas";
import { SHOP_CACHE_TAG } from "./shop-cache-tag";
import { filterQuery, type StyleFilter } from "./style-filter";

/**
 * Shop pages are rendered on the server. Next keeps each API answer for every
 * visitor, tagged "shop": when the owner changes anything, the API calls
 * /api/revalidate, which drops them all, so the next page shows the change.
 * The 60-second timer is only a safety net (the API's call failed, or it is
 * not set up). A shared link going viral costs the API about one request per
 * change, not one per visitor. `cache` is separate: within one request, the
 * page and its metadata share a single fetch.
 *
 * `connection()`: shop pages are never built ahead of time. A page without a
 * request-time input (like /reviews) would otherwise be rendered during the
 * build, which then needs the API and caches the shop as it was at build time.
 */
const REVALIDATE_SECONDS = 60;
const API_URL = serverEnv.API_INTERNAL_URL ?? env.NEXT_PUBLIC_API_URL;

async function getPublic<S extends z.ZodType>(path: string, schema: S): Promise<z.infer<S>> {
    await connection();
    const response = await fetch(`${API_URL}/public${path}`, {
        headers: { Accept: "application/json" },
        next: { revalidate: REVALIDATE_SECONDS, tags: [SHOP_CACHE_TAG] },
        signal: AbortSignal.timeout(10_000),
    });
    if (response.status === 404) notFound();
    if (!response.ok) throw new Error(`Shop API ${path} answered ${response.status}.`);
    return schema.parse(await response.json());
}

const shopResponseSchema = z.object({ shop: shopSchema });

/** Server only: used by the shop's server components. */
export const getShop = cache(async () => (await getPublic("/shop", shopResponseSchema)).shop);

export const getStyle = cache(
    async (slug: string) =>
        (await getPublic(`/styles/${encodeURIComponent(slug)}`, styleResponseSchema)).style,
);

/** Keyed by the query string: `cache` compares arguments by identity. */
const listStylesByQuery = cache(
    async (query: string) => (await getPublic(`/styles${query}`, stylesResponseSchema)).styles,
);

export function listStyles(filter: StyleFilter) {
    return listStylesByQuery(filterQuery(filter));
}

/** How many the home row shows; the reviews page shows all the API gives (60). */
export const HOME_REVIEWS = 12;
export const ALL_REVIEWS = 60;

/** Approved customer reviews, newest first. */
export const listReviews = cache(
    async (limit: number) =>
        (await getPublic(`/reviews?limit=${limit}`, reviewsResponseSchema)).reviews,
);
