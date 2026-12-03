import type { Metadata } from "next";
import { headers } from "next/headers";
import { priceLabel } from "./price-label";
import type { Shop, Style, StyleCard } from "./shop-schemas";

/** Plain text from the owner's description, for link previews. */
function summary(html: string, max = 160): string {
    const text = html
        .replace(/<[^>]*>/g, " ")
        .replace(/&nbsp;/g, " ")
        .replace(/\s+/g, " ")
        .trim();
    return text.length > max ? `${text.slice(0, max - 3).trimEnd()}...` : text;
}

/**
 * The address the shopper used (behind the proxy, from its forwarded headers),
 * so preview and canonical links carry the shop's real domain.
 */
async function siteOrigin(): Promise<URL | null> {
    const list = await headers();
    const host = list.get("x-forwarded-host") ?? list.get("host");
    const protocol = list.get("x-forwarded-proto") ?? "https";
    return host && URL.canParse(`${protocol}://${host}`) ? new URL(`${protocol}://${host}`) : null;
}

/** What WhatsApp, Instagram and search engines show for a shared style link. */
export async function styleMetadata(style: Style, shop: Shop): Promise<Metadata> {
    const description = [
        priceLabel(style.price),
        summary(style.description) || style.category?.name,
    ]
        .filter(Boolean)
        .join(". ");
    const images = style.previewImageUrl
        ? [{ url: style.previewImageUrl, width: 800, height: 800, alt: style.name }]
        : undefined;
    const url = `/styles/${style.slug}`;
    return {
        metadataBase: await siteOrigin(),
        title: style.name,
        description,
        alternates: { canonical: url },
        openGraph: {
            type: "website",
            siteName: shop.name,
            title: style.name,
            description,
            url,
            images,
        },
        twitter: { card: "summary_large_image", title: style.name, description, images },
    };
}

/** The grid of styles, when shared: the first card's photo as its image. */
export async function stylesMetadata(shop: Shop, first: StyleCard | null): Promise<Metadata> {
    const description = shop.tagline || `Hair styles from ${shop.name}, in photos and video.`;
    const images = first?.imageUrl
        ? [{ url: first.imageUrl, width: 480, height: 600, alt: first.name }]
        : undefined;
    return {
        metadataBase: await siteOrigin(),
        title: "Styles",
        description,
        alternates: { canonical: "/styles" },
        openGraph: {
            type: "website",
            siteName: shop.name,
            title: shop.name,
            description,
            url: "/styles",
            images,
        },
        twitter: { card: "summary_large_image", title: shop.name, description, images },
    };
}

/** The shop's home page: its name and tagline. */
export async function homeMetadata(shop: Shop): Promise<Metadata> {
    const description = shop.tagline || `Hair styles from ${shop.name}, in photos and video.`;
    return {
        metadataBase: await siteOrigin(),
        title: { absolute: shop.name },
        description,
        alternates: { canonical: "/" },
        openGraph: {
            type: "website",
            siteName: shop.name,
            title: shop.name,
            description,
            url: "/",
        },
    };
}
