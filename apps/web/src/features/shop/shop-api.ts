import { cache } from "react";
import { notFound } from "next/navigation";
import { env } from "@/lib/env";
import { z } from "zod";
import {
    reviewsResponseSchema,
    shopSchema,
    styleResponseSchema,
    stylesResponseSchema,
} from "./shop-schemas";
import { filterQuery, type StyleFilter } from "./style-filter";

/**
 * Shop pages are rendered on the server. Next keeps each API answer a minute
 * for every visitor (`revalidate`), on top of the API's own cache headers
 * (storefront-routes.ts): an owner's change usually shows within two or three
 * minutes, and a shared link going viral costs the API about one request a
 * minute. `cache` is separate: within one request, the page and its metadata
 * share a single fetch.
 */
const REVALIDATE_SECONDS = 60;

async function getPublic<S extends z.ZodType>(path: string, schema: S): Promise<z.infer<S>> {
    const response = await fetch(`${env.NEXT_PUBLIC_API_URL}/public${path}`, {
        headers: { Accept: "application/json" },
        next: { revalidate: REVALIDATE_SECONDS },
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
