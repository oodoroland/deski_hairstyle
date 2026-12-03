import type { Prisma } from "../../generated/prisma/client.js";
import type { VariantOption } from "./catalogue-schemas.js";
import type { OptionDefinition } from "./product-options.js";

/** Selects and mappers shared by product and variant services (admin shapes). */
export const variantSelect = {
    id: true,
    sku: true,
    options: true,
    priceKobo: true,
    compareAtPriceKobo: true,
    costPriceKobo: true,
    onHand: true,
    reserved: true,
    isDefault: true,
    isActive: true,
} satisfies Prisma.ProductVariantSelect;

export const productDetailSelect = {
    id: true,
    name: true,
    slug: true,
    description: true,
    features: true,
    tags: true,
    looks: true,
    status: true,
    publishAt: true,
    options: true,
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
    costPriceKobo: number | null;
    onHand: number;
    reserved: number;
    isDefault: boolean;
    isActive: boolean;
};

/** `options` is written only through the validated schema and checked to be an array in the DB. */
export function toVariant(row: VariantRow) {
    return { ...row, options: row.options as VariantOption[] };
}

/** `options` is written only by the services from validated variants (ADR-021). */
export function toProductDetail<T extends { options: unknown; variants: VariantRow[] }>(row: T) {
    return {
        ...row,
        options: row.options as OptionDefinition[],
        variants: row.variants.map(toVariant),
    };
}
