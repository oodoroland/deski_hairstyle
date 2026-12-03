import type { Shop } from "./shop-schemas";

export type ShopLink = { href: string; label: string };

/** How many categories fit in the header beside the other links. */
const HEADER_CATEGORIES = 3;

/**
 * The header's links on wide screens: home, every style, the first
 * categories, new arrivals. With no categories yet, best sellers takes their place.
 */
export function headerLinks(shop: Pick<Shop, "categories">): ShopLink[] {
    const categories = shop.categories.slice(0, HEADER_CATEGORIES).map((c) => ({
        href: `/styles?category=${c.slug}`,
        label: c.name,
    }));
    return [
        { href: "/", label: "Home" },
        { href: "/styles", label: "All styles" },
        ...(categories.length
            ? categories
            : [{ href: "/styles?collection=best-sellers", label: "Best sellers" }]),
        { href: "/styles?collection=new-arrivals", label: "New arrivals" },
    ];
}
