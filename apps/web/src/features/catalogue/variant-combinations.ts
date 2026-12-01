import type { VariantOption } from "./catalogue-schemas";

/** Mirrors the API caps (apps/api catalogue-schemas.ts). */
export const MAX_VARIANTS_ON_CREATE = 50;
export const MAX_OPTIONS = 5;

/** An option being defined on the add-product form: a name and the values it comes in. */
export type OptionDraft = { id: string; name: string; values: string[] };
export type OptionGroup = { name: string; values: string[] };

/** Options that can be used: a name and at least one value. Half-filled rows are skipped. */
export function optionGroups(drafts: OptionDraft[]): OptionGroup[] {
    return drafts
        .map((draft) => ({ name: draft.name.trim(), values: draft.values }))
        .filter((group) => group.name && group.values.length > 0);
}

/** What stops the options from being saved, or null. */
export function optionsError(drafts: OptionDraft[]): string | null {
    if (drafts.some((draft) => !draft.name.trim() !== (draft.values.length === 0))) {
        return "Each option needs a name and at least one value.";
    }
    const names = optionGroups(drafts).map((group) => group.name.toLowerCase());
    if (new Set(names).size !== names.length) return "Each option name can be used once.";
    if (names.length === 0) return "Add an option, or choose One version.";
    return null;
}

/** Every combination, first option varying slowest: 16" Straight, 16" Body Wave, 18" Straight… */
export function combinations(groups: OptionGroup[]): VariantOption[][] {
    let result: VariantOption[][] = [[]];
    for (const group of groups) {
        result = result.flatMap((options) =>
            group.values.map((value) => [...options, { name: group.name, value }]),
        );
    }
    return result;
}

/** Stable identity for a combination, used to remember edits while options change. */
export function combinationKey(options: VariantOption[]): string {
    return options.map((o) => `${o.name.toLowerCase()}=${o.value.toLowerCase()}`).join("|");
}

/**
 * Options with one value are the same on every version (e.g. Colour: Red): shown
 * once above the list instead of on every row. The rest tell versions apart.
 */
export function splitShared<T extends { values: readonly string[] }>(groups: T[]) {
    return {
        shared: groups.filter((group) => group.values.length === 1),
        varying: groups.filter((group) => group.values.length > 1),
    };
}

/** "16\" · Straight": a version's values for the options that vary, in option order. */
export function versionLabel(options: VariantOption[], varyingNames: string[]): string {
    const label = options
        .filter((option) => varyingNames.includes(option.name))
        .map((option) => option.value)
        .join(" · ");
    return label || "Standard";
}
