import type { Metadata } from "next";
import { priceLabel } from "./price-label";
import { siteOrigin } from "./site-origin";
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

/** The home hero, cropped to the 1200 by 630 that link previews expect. */
const HOME_SHARE_IMAGE = { url: "/home/share.jpg", width: 1200, height: 630 };

/** The shop's home page: its name, tagline and hero photo. */
export async function homeMetadata(shop: Shop): Promise<Metadata> {
    const description = shop.tagline || `Hair styles from ${shop.name}, in photos and video.`;
    const images = [{ ...HOME_SHARE_IMAGE, alt: shop.name }];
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
            images,
        },
        twitter: { card: "summary_large_image", title: shop.name, description, images },
    };
}
