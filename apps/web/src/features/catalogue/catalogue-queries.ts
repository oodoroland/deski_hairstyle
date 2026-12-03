"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/components/ui/toast";
import { inventoryKeys } from "@/features/inventory/inventory-keys";
import {
    addOption,
    addVariant,
    createCategory,
    createProduct,
    deleteCategory,
    deleteProduct,
    hideProduct,
    getProduct,
    getProductSummary,
    listCategories,
    listProducts,
    listTags,
    renameCategory,
    updateProduct,
    updateVariant,
    type ProductFilters,
} from "./catalogue-api";
import {
    categoryAdded,
    categoryDeleted,
    categoryRenamed,
    productCreated,
    productDeleted,
    productHidden,
    productUpdated,
    optionAdded,
    variantAdded,
    variantUpdated,
    type ToastMessage,
} from "./catalogue-messages";

/** Query keys: invalidating a prefix refreshes everything beneath it. */
export const catalogueKeys = {
    all: ["catalogue"] as const,
    categories: () => [...catalogueKeys.all, "categories"] as const,
    products: () => [...catalogueKeys.all, "products"] as const,
    productList: (filters: ProductFilters) =>
        [...catalogueKeys.products(), "list", filters] as const,
    productSummary: () => [...catalogueKeys.products(), "summary"] as const,
    product: (id: string) => [...catalogueKeys.products(), "detail", id] as const,
    tags: () => [...catalogueKeys.products(), "tags"] as const,
};

export function useCategories() {
    return useQuery({
        queryKey: catalogueKeys.categories(),
        queryFn: ({ signal }) => listCategories(signal),
    });
}

/** Keeps the previous page on screen while the next filters load. */
export function useProductList(filters: ProductFilters) {
    return useQuery({
        queryKey: catalogueKeys.productList(filters),
        queryFn: ({ signal }) => listProducts(filters, signal),
        placeholderData: keepPreviousData,
    });
}

export function useProductSummary() {
    return useQuery({
        queryKey: catalogueKeys.productSummary(),
        queryFn: ({ signal }) => getProductSummary(signal),
    });
}

export function useProductTags() {
    return useQuery({ queryKey: catalogueKeys.tags(), queryFn: ({ signal }) => listTags(signal) });
}

export function useProduct(id: string) {
    return useQuery({
        queryKey: catalogueKeys.product(id),
        queryFn: ({ signal }) => getProduct(id, signal),
    });
}

/**
 * Catalogue changes show up in product lists, category counts and the stock
 * page (names, variants), so all of those refresh. Every success shows a toast.
 */
function useCatalogueMutation<TArgs extends unknown[], TResult>(
    mutationFn: (...args: TArgs) => Promise<TResult>,
    message: (args: TArgs, result: TResult) => ToastMessage,
) {
    const queryClient = useQueryClient();
    const toast = useToast();
    return useMutation({
        mutationFn: (args: TArgs) => mutationFn(...args),
        onSuccess: (result, args) => {
            const { title, description } = message(args, result);
            toast.success(title, description);
            return Promise.all([
                queryClient.invalidateQueries({ queryKey: catalogueKeys.all }),
                queryClient.invalidateQueries({ queryKey: inventoryKeys.all }),
            ]);
        },
    });
}

export const useCreateCategory = () =>
    useCatalogueMutation(createCategory, (_args, { category }) => categoryAdded(category.name));
export const useRenameCategory = () =>
    useCatalogueMutation(renameCategory, (_args, { category }) => categoryRenamed(category.name));
export const useDeleteCategory = () => useCatalogueMutation(deleteCategory, categoryDeleted);
export const useCreateProduct = () =>
    useCatalogueMutation(createProduct, (_args, { product }) => productCreated(product));
export const useUpdateProduct = () =>
    useCatalogueMutation(updateProduct, (_args, { product }) => productUpdated(product.name));
export const useDeleteProduct = () => useCatalogueMutation(deleteProduct, productDeleted);
export const useHideProduct = () =>
    useCatalogueMutation(hideProduct, (_args, { product }) => productHidden(product.name));
export const useAddVariant = () =>
    useCatalogueMutation(addVariant, (_args, { variant }) => variantAdded(variant.options));
export const useAddOption = () =>
    useCatalogueMutation(addOption, ([, option]) => optionAdded(option.name));
export const useUpdateVariant = () =>
    useCatalogueMutation(updateVariant, ([, , changes], { variant }) =>
        variantUpdated(changes, variant.options),
    );
