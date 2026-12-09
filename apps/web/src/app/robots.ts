import type { MetadataRoute } from "next";
import { siteOrigin } from "@/features/shop/site-origin";

/**
 * Search engines may crawl the shop, not the dashboard, sign-in, review
 * invites or the web's own API routes. Whether a domain is indexed at all is
 * nginx's call (X-Robots-Tag), so a test domain stays out of search.
 */
export default async function robots(): Promise<MetadataRoute.Robots> {
    const origin = await siteOrigin();
    return {
        rules: {
            userAgent: "*",
            allow: "/",
            disallow: ["/dashboard", "/login", "/review/", "/api/"],
        },
        sitemap: origin ? new URL("/sitemap.xml", origin).href : undefined,
    };
}
