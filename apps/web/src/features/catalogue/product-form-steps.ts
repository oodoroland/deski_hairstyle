import type { FormErrors } from "./form-errors";

/**
 * Add product, following the product, then versions, then prices flow (ADR-021):
 * shared details, images, whether it comes in versions, then prices and stock.
 */
export const CREATE_STEPS = ["details", "media", "versions", "pricing"] as const;
export type CreateStepId = (typeof CREATE_STEPS)[number];

/** Edit product: variants (prices, options, stock per variant) are managed on their own step. */
export const EDIT_STEPS = ["details", "media", "variants"] as const;
export type EditStepId = (typeof EDIT_STEPS)[number];

const PRICING_FIELDS = new Set(["price", "compareAtPrice", "costPrice", "sku", "openingStock"]);

/** Which step a form field lives on. Anything unknown (incl. "form") belongs to no step. */
function stepOf(field: string): CreateStepId | null {
    if (field === "form" || field === "publishAt") return null;
    if (field === "options") return "versions";
    if (PRICING_FIELDS.has(field) || field.startsWith("variants.")) return "pricing";
    return "details";
}

export function stepsWithErrors(errors: FormErrors): Set<CreateStepId> {
    const steps = new Set<CreateStepId>();
    for (const [field, message] of Object.entries(errors)) {
        const step = message ? stepOf(field) : null;
        if (step) steps.add(step);
    }
    return steps;
}

/** The earliest step (in order) that has an error, to open after a failed save. */
export function firstStepWithError(errors: FormErrors): CreateStepId | null {
    const withErrors = stepsWithErrors(errors);
    return CREATE_STEPS.find((step) => withErrors.has(step)) ?? null;
}
