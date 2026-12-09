import type { MetadataRoute } from "next";
import { listStyles } from "@/features/shop/shop-api";
import { siteOrigin } from "@/features/shop/site-origin";
import { ALL_STYLES } from "@/features/shop/style-filter";

/**
 * The shop's pages and every published style, for search engines. Built per
 * request from the API's cached answer, so a new style is listed at once.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const origin = await siteOrigin();
    if (!origin) return [];
    const url = (path: string) => new URL(path, origin).href;
    const styles = await listStyles(ALL_STYLES);
    return [
        { url: url("/"), changeFrequency: "daily", priority: 1 },
        { url: url("/styles"), changeFrequency: "daily", priority: 0.9 },
        { url: url("/reviews"), changeFrequency: "weekly", priority: 0.5 },
        ...styles.map((style) => ({
            url: url(`/styles/${encodeURIComponent(style.slug)}`),
            changeFrequency: "weekly" as const,
            priority: 0.8,
        })),
    ];
}
