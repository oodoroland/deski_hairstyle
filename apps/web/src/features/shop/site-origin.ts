import { headers } from "next/headers";

/**
 * The address the shopper used, so canonical, preview and sitemap links carry
 * the shop's real domain on any environment. Behind nginx, X-Forwarded-Host
 * and -Proto are set by the proxy, which replaces whatever the client sent.
 */
export async function siteOrigin(): Promise<URL | null> {
    const list = await headers();
    const host = list.get("x-forwarded-host") ?? list.get("host");
    const protocol = list.get("x-forwarded-proto") ?? "https";
    return host && URL.canParse(`${protocol}://${host}`) ? new URL(`${protocol}://${host}`) : null;
}
