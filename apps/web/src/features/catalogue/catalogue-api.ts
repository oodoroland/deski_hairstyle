import type { ProductLook } from "./product-looks";
import { apiRequest } from "@/lib/api-client";
import {
    categoriesResponseSchema,
    categoryResponseSchema,
    productListResponseSchema,
    productSummaryResponseSchema,
    tagsResponseSchema,
    type ProductStatus,
    type StockStatus,
    productResponseSchema,
    variantResponseSchema,
} from "./catalogue-schemas";

type VariantPayload = {
    priceKobo: number;
    compareAtPriceKobo: number | null;
    costPriceKobo: number | null;
    /** Omitted: generated on create, unchanged on update. */
    sku?: string;
    options: { name: string; value: string }[];
};
type ProductFields = {
    name: string;
    /** HTML from the rich-text editor; the API sanitises it. */
    description: string;
    features: string[];
    tags: string[];
    looks: ProductLook[];
    categoryId: string | null;
    status: ProductStatus;
    /** ISO date-time for a scheduled product, else null. */
    publishAt: string | null;
};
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

export type ProductFilters = {
    page: number;
    q: string;
    categoryId: string;
    status: StockStatus | "";
    sort: "name" | "updated";
    dir: "asc" | "desc";
};

export const PRODUCTS_PER_PAGE = 20;

export function listProducts(filters: ProductFilters, signal?: AbortSignal) {
    const params = new URLSearchParams({
        page: String(filters.page),
        limit: String(PRODUCTS_PER_PAGE),
        sort: filters.sort,
        dir: filters.dir,
    });
    if (filters.q) params.set("q", filters.q);
    if (filters.categoryId) params.set("categoryId", filters.categoryId);
    if (filters.status) params.set("status", filters.status);
    return apiRequest(`/admin/products?${params}`, {
        schema: productListResponseSchema,
        ...optionalSignal(signal),
    });
}

export function getProductSummary(signal?: AbortSignal) {
    return apiRequest("/admin/products/summary", {
        schema: productSummaryResponseSchema,
        ...optionalSignal(signal),
    });
}

export function getProduct(id: string, signal?: AbortSignal) {
    return apiRequest(`/admin/products/${id}`, {
        schema: productResponseSchema,
        ...optionalSignal(signal),
    });
}

export type NewVariant = VariantPayload & { openingStock: number };

/** variants in display order; defaultIndex picks the one shown first in the shop. */
export function createProduct(
    fields: ProductFields & { variants: NewVariant[]; defaultIndex: number },
) {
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

/** Hides a product from the shop without touching anything else. */
export function hideProduct(id: string) {
    return apiRequest(`/admin/products/${id}`, {
        method: "PATCH",
        json: { status: "DRAFT" },
        schema: productResponseSchema,
    });
}

export function deleteProduct(id: string) {
    return apiRequest(`/admin/products/${id}`, { method: "DELETE" });
}

export function addVariant(productId: string, variant: NewVariant) {
    return apiRequest(`/admin/products/${productId}/variants`, {
        method: "POST",
        json: variant,
        schema: variantResponseSchema,
    });
}

/** A new option on every existing variant, each getting `value`. Returns the product. */
export function addOption(productId: string, option: { name: string; value: string }) {
    return apiRequest(`/admin/products/${productId}/options`, {
        method: "POST",
        json: option,
        schema: productResponseSchema,
    });
}

export function updateVariant(productId: string, variantId: string, changes: VariantChanges) {
    return apiRequest(`/admin/products/${productId}/variants/${variantId}`, {
        method: "PATCH",
        json: changes,
        schema: variantResponseSchema,
    });
}

export function listTags(signal?: AbortSignal) {
    return apiRequest("/admin/products/tags", {
        schema: tagsResponseSchema,
        ...optionalSignal(signal),
    });
}
