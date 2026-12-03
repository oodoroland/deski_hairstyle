import type { NewVariant } from "./catalogue-api";
import {
    toVariantPayload,
    variantFormSchema,
    type VariantFormValues,
    type VariantOption,
} from "./catalogue-schemas";
import { zodErrors, type FormErrors } from "./form-errors";

/** Fields a manager can change per variant in the variants list; the rest come from Details. */
export type VariantEdit = Partial<
    Pick<VariantFormValues, "price" | "compareAtPrice" | "openingStock">
>;
export type NewVariantRow = { key: string; options: VariantOption[] };

/** A row's values: Details prices with the row's own edits on top. SKUs are generated. */
export function rowValues(base: VariantFormValues, edit: VariantEdit = {}): VariantFormValues {
    return { ...base, sku: "", openingStock: "", ...edit };
}

type Result = { variants: NewVariant[]; errors: FormErrors };

function toNewVariant(values: VariantFormValues): NewVariant | FormErrors {
    const parsed = variantFormSchema.safeParse(values);
    if (!parsed.success) return zodErrors(parsed.error);
    return { ...toVariantPayload(parsed.data), openingStock: parsed.data.openingStock };
}

const isVariant = (value: NewVariant | FormErrors): value is NewVariant => "priceKobo" in value;

/**
 * No list (one combination or none): the Details fields as they are, SKU and stock included.
 * A list: Details prices are checked once (errors stay on Details), then
 * each row; a row's errors are keyed "variants.<index>.<field>".
 */
export function buildNewVariants(
    base: VariantFormValues,
    rows: NewVariantRow[],
    edits: Record<string, VariantEdit>,
    { asList }: { asList: boolean },
): Result {
    if (!asList) {
        const single = toNewVariant({ ...base, options: rows[0]?.options ?? [] });
        return isVariant(single)
            ? { variants: [single], errors: {} }
            : { variants: [], errors: single };
    }

    const shared = toNewVariant(rowValues(base));
    if (!isVariant(shared)) return { variants: [], errors: shared };

    const variants: NewVariant[] = [];
    const errors: FormErrors = {};
    rows.forEach((row, index) => {
        const result = toNewVariant({ ...rowValues(base, edits[row.key]), options: row.options });
        if (isVariant(result)) variants.push(result);
        else {
            for (const [field, message] of Object.entries(result)) {
                errors[`variants.${index}.${field}`] = message;
            }
        }
    });
    return { variants, errors };
}
