import { env } from "@/lib/env";
import type { z } from "zod";
import {
    styleResponseSchema,
    stylesResponseSchema,
    type Style,
    type StyleCard,
} from "./shop-schemas";
import { filterQuery, type StyleFilter } from "./style-filter";

/**
 * The showroom's reads from the browser, after the first page came from the
 * server. The API lets shared caches keep these a minute, like the server's.
 */
async function getPublic<S extends z.ZodType>(
    path: string,
    schema: S,
    signal?: AbortSignal,
): Promise<z.infer<S>> {
    const timeout = AbortSignal.timeout(15_000);
    const response = await fetch(`${env.NEXT_PUBLIC_API_URL}/public${path}`, {
        headers: { Accept: "application/json" },
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
    if (!response.ok) throw new Error(`Shop API ${path} answered ${response.status}.`);
    return schema.parse(await response.json());
}

export async function fetchStyle(slug: string): Promise<Style> {
    return (await getPublic(`/styles/${encodeURIComponent(slug)}`, styleResponseSchema)).style;
}

export async function fetchStyles(filter: StyleFilter, signal: AbortSignal): Promise<StyleCard[]> {
    return (await getPublic(`/styles${filterQuery(filter)}`, stylesResponseSchema, signal)).styles;
}
