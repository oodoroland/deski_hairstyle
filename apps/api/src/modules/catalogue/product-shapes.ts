import type { Prisma } from "../../generated/prisma/client.js";
import type { VariantOption } from "./catalogue-schemas.js";

/** Selects and mappers shared by product and variant services (admin shapes). */
export const variantSelect = {
    id: true,
    sku: true,
    options: true,
    priceKobo: true,
    compareAtPriceKobo: true,
    isDefault: true,
    isActive: true,
} satisfies Prisma.ProductVariantSelect;

export const productDetailSelect = {
    id: true,
    name: true,
    slug: true,
    description: true,
    createdAt: true,
    updatedAt: true,
    category: { select: { id: true, name: true } },
    variants: { select: variantSelect, orderBy: [{ createdAt: "asc" }, { id: "asc" }] },
} satisfies Prisma.ProductSelect;

type VariantRow = {
    id: string;
    sku: string | null;
    options: unknown;
    priceKobo: number;
    compareAtPriceKobo: number | null;
    isDefault: boolean;
    isActive: boolean;
};

/** `options` is written only through the validated schema and checked to be an array in the DB. */
export function toVariant(row: VariantRow) {
    return { ...row, options: row.options as VariantOption[] };
}

export function toProductDetail<T extends { variants: VariantRow[] }>(row: T) {
    return { ...row, variants: row.variants.map(toVariant) };
}

/** Order-insensitive, case-insensitive identity of a variant's options. */
export function optionsKey(options: VariantOption[]): string {
    return options
        .map((o) => `${o.name.toLowerCase()}=${o.value.toLowerCase()}`)
        .sort()
        .join("|");
}
