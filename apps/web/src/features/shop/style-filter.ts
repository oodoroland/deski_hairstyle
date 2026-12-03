import { isLookSlug, type LookSlug } from "./looks";

/**
 * The showroom shows one filter at a time: every style, a collection, a look
 * or a category. It lives in the address (?collection=, ?look= or ?category=),
 * so a reload, a shared link or the back button keeps the same list.
 */

export const COLLECTIONS = [
    { key: "best-sellers", label: "Best sellers" },
    { key: "new-arrivals", label: "New arrivals" },
    { key: "in-stock", label: "Ready to ship" },
    { key: "under-100k", label: "Under ₦100k" },
] as const;

export type CollectionKey = (typeof COLLECTIONS)[number]["key"];

export type StyleFilter =
    | { kind: "all" }
    | { kind: "collection"; key: CollectionKey }
    | { kind: "look"; slug: LookSlug }
    | { kind: "category"; slug: string };

export const ALL_STYLES: StyleFilter = { kind: "all" };

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

type Params = URLSearchParams | Record<string, string | string[] | undefined>;

function param(params: Params, name: string): string | undefined {
    const value = params instanceof URLSearchParams ? params.get(name) : params[name];
    return typeof value === "string" ? value : undefined;
}

/** Anything unknown in the address falls back to every style. */
export function parseFilter(params: Params): StyleFilter {
    const collection = COLLECTIONS.find((c) => c.key === param(params, "collection"));
    if (collection) return { kind: "collection", key: collection.key };
    const look = param(params, "look");
    if (isLookSlug(look)) return { kind: "look", slug: look };
    const category = param(params, "category");
    if (category && SLUG.test(category) && category.length <= 80) {
        return { kind: "category", slug: category };
    }
    return ALL_STYLES;
}

/** The query string for a filter, with its "?", or "" for every style. */
export function filterQuery(filter: StyleFilter): string {
    if (filter.kind === "collection") return `?collection=${filter.key}`;
    if (filter.kind === "look") return `?look=${filter.slug}`;
    if (filter.kind === "category") return `?category=${filter.slug}`;
    return "";
}

export function sameFilter(a: StyleFilter, b: StyleFilter): boolean {
    return filterQuery(a) === filterQuery(b);
}

/** A style's address, keeping the list it was chosen from. */
export function styleHref(slug: string, filter: StyleFilter): string {
    return `/styles/${slug}${filterQuery(filter)}`;
}
