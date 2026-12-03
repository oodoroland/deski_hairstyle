import type { z } from "zod";
import { ApiError } from "@/lib/api-error";

/** Flat form errors keyed by form field: name, price, options, features, "variants.2.price"… */
export type FormErrors = Partial<Record<string, string>>;

const RENAMED: Partial<Record<string, string>> = {
    priceKobo: "price",
    compareAtPriceKobo: "compareAtPrice",
    costPriceKobo: "costPrice",
};

/** "priceKobo" becomes "price"; anything inside a list ("options.0.name", "tags.2") becomes the list. */
function fieldName([first = "", ...rest]: string[]): string {
    return rest.length > 0 ? first : (RENAMED[first] ?? first);
}

/**
 * API paths to form fields. A new product's variants keep their index:
 * "variants.2.priceKobo" becomes "variants.2.price". List-level problems (duplicate
 * variants, the default) belong to the options that made the list.
 */
function formField(apiPath: string): string {
    const [first = "", index, ...rest] = apiPath.split(".");
    if (first === "variants" && index !== undefined && rest.length > 0) {
        return `variants.${index}.${fieldName(rest)}`;
    }
    if (first === "variants" || first === "defaultIndex") return "options";
    return fieldName(index === undefined ? [first] : [first, index, ...rest]);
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
