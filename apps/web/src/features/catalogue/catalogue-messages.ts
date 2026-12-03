import { formatDateTime } from "@/lib/format-date";
import { variantLabel, type VariantOption } from "./catalogue-schemas";

/** What a toast says after a change. Kept here so wording is easy to find and change. */
export type ToastMessage = { title: string; description?: string };

export const categoryAdded = (name: string): ToastMessage => ({
    title: "Category added",
    description: `"${name}" is ready to use.`,
});

export const categoryRenamed = (name: string): ToastMessage => ({
    title: "Category renamed",
    description: `Now called "${name}".`,
});

export const categoryDeleted = (): ToastMessage => ({ title: "Category deleted" });

type ProductSaved = { name: string; status: string; publishAt: string | null };

/** Says what happened to the product: published, saved as a draft, or scheduled. */
export function productCreated({ name, status, publishAt }: ProductSaved): ToastMessage {
    if (status === "DRAFT") {
        return { title: "Draft saved", description: `"${name}" is saved and not published yet.` };
    }
    if (publishAt) {
        return {
            title: "Product scheduled",
            description: `"${name}" will be published on ${formatDateTime(publishAt)}.`,
        };
    }
    return { title: "Product published", description: `"${name}" is published.` };
}

export const productUpdated = (name: string): ToastMessage => ({
    title: "Changes saved",
    description: `"${name}" is up to date.`,
});

export const productDeleted = (): ToastMessage => ({ title: "Product deleted" });

export const productHidden = (name: string): ToastMessage => ({
    title: "Saved as draft",
    description: `"${name}" is hidden from the shop. Its orders are unchanged.`,
});

export const variantAdded = (options: VariantOption[]): ToastMessage => ({
    title: "Variant added",
    description: variantLabel(options),
});

export const optionAdded = (name: string): ToastMessage => ({
    title: "Option added",
    description: `Every variant now has a ${name}.`,
});

type VariantChange = { isActive?: boolean; isDefault?: true };

export function variantUpdated(changes: VariantChange, options: VariantOption[]): ToastMessage {
    const label = variantLabel(options);
    if (changes.isDefault) return { title: "Default variant changed", description: label };
    if (changes.isActive === false) return { title: "Variant deactivated", description: label };
    if (changes.isActive === true) return { title: "Variant activated", description: label };
    return { title: "Variant saved", description: label };
}

export const stockChanged = (kind: "restock" | "adjust", onHand: number): ToastMessage => ({
    title: kind === "restock" ? "Stock added" : "Stock adjusted",
    description: `${onHand} on hand now.`,
});
