/**
 * The shop sections a product can be shown under (API: PRODUCT_LOOKS). The
 * owner sees plain words; the shop's own names live in features/shop/looks.ts.
 */
export const PRODUCT_LOOKS = ["EVERYDAY", "OCCASION", "GLUELESS"] as const;
export type ProductLook = (typeof PRODUCT_LOOKS)[number];

export const LOOK_CHOICES: { value: ProductLook; label: string }[] = [
    { value: "EVERYDAY", label: "Everyday wear" },
    { value: "OCCASION", label: "Special occasions" },
    { value: "GLUELESS", label: "Glueless (easy to wear)" },
];
