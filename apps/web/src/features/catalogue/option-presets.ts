/**
 * Quick-pick values for common options on the add-product form. Shop knowledge,
 * not rules: any other option or value can be typed, and the API accepts any value.
 */
export const OPTION_PRESETS = [
    {
        name: "Length",
        values: ['12"', '14"', '16"', '18"', '20"', '22"', '24"', '26"', '28"', '30"'],
    },
    {
        name: "Texture",
        values: ["Straight", "Body Wave", "Deep Wave", "Water Wave", "Curly", "Kinky Curly"],
    },
] as const;

/** Preset values for an option name, matched without case; [] for other options. */
export function presetValues(name: string): readonly string[] {
    const preset = OPTION_PRESETS.find((p) => p.name.toLowerCase() === name.trim().toLowerCase());
    return preset?.values ?? [];
}
