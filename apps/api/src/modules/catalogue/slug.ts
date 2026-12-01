import { errors } from "../../lib/errors.js";

/**
 * URL slug derived from a name: "Bone Straight 16\"" becomes "bone-straight-16".
 * Slugs are unique, which makes names unique per table (case and punctuation
 * insensitive). Throws a field error when nothing usable remains.
 */
export function slugify(name: string): string {
    const slug = name
        .normalize("NFKD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 80)
        .replace(/-+$/, "");

    if (!slug) throw errors.validation({ name: "Must contain at least one letter or number." });
    return slug;
}
