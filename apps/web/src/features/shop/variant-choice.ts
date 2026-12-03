import type { StyleVariant } from "./shop-schemas";

/** The version shown first: the owner's default if it is in stock, else the first in stock. */
export function initialVariant(variants: StyleVariant[]): StyleVariant | null {
    return (
        variants.find((v) => v.isDefault && v.inStock) ??
        variants.find((v) => v.inStock) ??
        variants.find((v) => v.isDefault) ??
        variants[0] ??
        null
    );
}

export function valueOf(variant: StyleVariant, optionName: string): string | undefined {
    return variant.options.find((option) => option.name === optionName)?.value;
}

/**
 * The version a shopper gets by tapping one option value: the one keeping
 * their other choices, else the closest one with that value (in stock first).
 */
export function variantFor(
    variants: StyleVariant[],
    current: StyleVariant,
    optionName: string,
    value: string,
): StyleVariant | null {
    const withValue = variants.filter((v) => valueOf(v, optionName) === value);
    const keepsOthers = withValue.find((v) =>
        current.options.every((o) => o.name === optionName || valueOf(v, o.name) === o.value),
    );
    return keepsOthers ?? withValue.find((v) => v.inStock) ?? withValue[0] ?? null;
}
