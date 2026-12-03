import { Feather, Sun, Wine, type LucideIcon } from "lucide-react";

/**
 * The shop's looks: fixed sections the owner puts each style under (API:
 * ProductLook, ?look=). Shoppers see these names; the owner's form uses plain
 * words (features/catalogue/product-looks.ts).
 */
export const LOOKS = [
    { slug: "everyday", label: "Everyday Wear", icon: Sun },
    { slug: "occasion", label: "Special Occasions", icon: Wine },
    { slug: "glueless", label: "Easy to Wear (Glueless)", icon: Feather },
] as const satisfies readonly { slug: string; label: string; icon: LucideIcon }[];

export type LookSlug = (typeof LOOKS)[number]["slug"];

export function isLookSlug(value: string | undefined): value is LookSlug {
    return LOOKS.some((look) => look.slug === value);
}
