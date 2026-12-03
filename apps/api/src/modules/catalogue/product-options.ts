import type { VariantOption } from "./catalogue-schemas.js";

/** One choice a product comes in, e.g. { name: "Length", values: ['16"', '20"'] } (ADR-021). */
export type OptionDefinition = { name: string; values: string[] };

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** Option names of a variant, compared without case: "Length" and "length" are one option. */
export function sameOptionNames(a: VariantOption[], b: VariantOption[]): boolean {
    return a.length === b.length && a.every((option) => b.some((o) => same(o.name, option.name)));
}

/**
 * A variant's options in the product's order and spelling of names, or null when
 * the variant does not have exactly the product's options. Values keep the
 * variant's spelling: a new value is how it was typed.
 */
export function alignOptions(
    definitions: OptionDefinition[],
    options: VariantOption[],
): VariantOption[] | null {
    if (options.length !== definitions.length) return null;
    const aligned: VariantOption[] = [];
    for (const definition of definitions) {
        const match = options.find((option) => same(option.name, definition.name));
        if (!match) return null;
        const known = definition.values.find((value) => same(value, match.value));
        aligned.push({ name: definition.name, value: known ?? match.value });
    }
    return aligned;
}

/**
 * The product's options after its variants changed: names keep their order,
 * values keep theirs, values no variant uses any more are dropped, and new
 * values are added at the end in the order they appear.
 */
export function nextDefinitions(
    current: OptionDefinition[],
    variants: VariantOption[][],
): OptionDefinition[] {
    return current.map((definition) => {
        const used: string[] = [];
        for (const options of variants) {
            const option = options.find((o) => same(o.name, definition.name));
            if (option && !used.some((value) => same(value, option.value))) used.push(option.value);
        }
        const kept = definition.values.filter((value) => used.some((u) => same(u, value)));
        const added = used.filter((value) => !kept.some((k) => same(k, value)));
        return { name: definition.name, values: [...kept, ...added] };
    });
}

/** A new product's options: names in the first variant's order, values as they appear. */
export function definitionsFrom(variants: VariantOption[][]): OptionDefinition[] {
    const names = (variants[0] ?? []).map((option) => ({ name: option.name, values: [] }));
    return nextDefinitions(names, variants);
}
