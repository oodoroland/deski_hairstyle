/** Order-insensitive, case-insensitive identity of a variant's options. */
export function optionsKey(options: { name: string; value: string }[]): string {
    return options
        .map((o) => `${o.name.toLowerCase()}=${o.value.toLowerCase()}`)
        .sort()
        .join("|");
}
