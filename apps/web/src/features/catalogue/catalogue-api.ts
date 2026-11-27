import { apiRequest } from "@/lib/api-client";
import {
    categoriesResponseSchema,
    categoryResponseSchema,
    productListResponseSchema,
    productResponseSchema,
    variantResponseSchema,
} from "./catalogue-schemas";

type VariantPayload = {
    priceKobo: number;
    compareAtPriceKobo: number | null;
    /** Omitted: generated on create, unchanged on update. */
    sku?: string;
    options: { name: string; value: string }[];
};
type ProductFields = { name: string; description: string; categoryId: string | null };
type VariantChanges = Partial<VariantPayload & { isActive: boolean; isDefault: true }>;

const optionalSignal = (signal?: AbortSignal) => (signal ? { signal } : {});

export function listCategories(signal?: AbortSignal) {
    return apiRequest("/admin/categories", {
        schema: categoriesResponseSchema,
        ...optionalSignal(signal),
    });
}

export function createCategory(name: string) {
    return apiRequest("/admin/categories", {
        method: "POST",
        json: { name },
        schema: categoryResponseSchema,
    });
}

export function renameCategory(id: string, name: string) {
    return apiRequest(`/admin/categories/${id}`, {
        method: "PATCH",
        json: { name },
        schema: categoryResponseSchema,
    });
}

export function deleteCategory(id: string) {
    return apiRequest(`/admin/categories/${id}`, { method: "DELETE" });
}

export function listProducts(page: number, signal?: AbortSignal) {
    return apiRequest(`/admin/products?page=${page}&limit=20`, {
        schema: productListResponseSchema,
        ...optionalSignal(signal),
    });
}

export function getProduct(id: string, signal?: AbortSignal) {
    return apiRequest(`/admin/products/${id}`, {
        schema: productResponseSchema,
        ...optionalSignal(signal),
    });
}

export function createProduct(fields: ProductFields & { variant: VariantPayload }) {
    return apiRequest("/admin/products", {
        method: "POST",
        json: fields,
        schema: productResponseSchema,
    });
}

export function updateProduct(id: string, fields: ProductFields) {
    return apiRequest(`/admin/products/${id}`, {
        method: "PATCH",
        json: fields,
        schema: productResponseSchema,
    });
}

export function deleteProduct(id: string) {
    return apiRequest(`/admin/products/${id}`, { method: "DELETE" });
}

export function addVariant(productId: string, variant: VariantPayload) {
    return apiRequest(`/admin/products/${productId}/variants`, {
        method: "POST",
        json: variant,
        schema: variantResponseSchema,
    });
}

export function updateVariant(productId: string, variantId: string, changes: VariantChanges) {
    return apiRequest(`/admin/products/${productId}/variants/${variantId}`, {
        method: "PATCH",
        json: changes,
        schema: variantResponseSchema,
    });
}
