import type { z } from "zod";
import { ApiError } from "@/lib/api-error";

/** Flat form errors keyed by form field: name, description, categoryId, price, oldPrice, sku, options. */
export type FormErrors = Partial<Record<string, string>>;

/** API paths → form fields: "variant.priceKobo" → "price", "options.0.name" → "options". */
function formField(apiPath: string): string {
    const [first = "", second] = apiPath.replace(/^variant\./, "").split(".");
    if (first === "priceKobo") return "price";
    if (first === "compareAtPriceKobo") return "oldPrice";
    return second !== undefined && first === "options" ? "options" : first;
}

export function zodErrors(error: z.ZodError): FormErrors {
    const errors: FormErrors = {};
    for (const issue of error.issues) {
        const key = String(issue.path[0] ?? "form");
        errors[key] ??= issue.message;
    }
    return errors;
}

/** Field errors from a 400 response, or a general message under "form". */
export function apiErrors(error: unknown): FormErrors {
    if (error instanceof ApiError && Object.keys(error.fields).length > 0) {
        const errors: FormErrors = {};
        for (const [path, message] of Object.entries(error.fields)) {
            errors[formField(path)] ??= message;
        }
        return errors;
    }
    return {
        form: error instanceof ApiError ? error.message : "Something went wrong. Please try again.",
    };
}
