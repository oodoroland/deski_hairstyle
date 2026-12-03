"use client";

import { useConfirm } from "@/components/ui/confirm-dialog";
import { ApiError, errorMessage } from "@/lib/api-error";
import { useDeleteProduct, useHideProduct } from "../catalogue-queries";
import type { ProductStatus } from "../catalogue-schemas";

type DeletableProduct = { id: string; name: string; status: ProductStatus };

/**
 * Deleting a product, for the list and the editor: confirm, delete, and when
 * the shop refuses, say why in a modal. A product with orders cannot be
 * deleted; if it is still on sale, the same modal offers to save it as a draft.
 * Resolves true only when the product was deleted.
 */
export function useProductDelete() {
    const confirm = useConfirm();
    const deleteProduct = useDeleteProduct();
    const hideProduct = useHideProduct();

    async function remove(product: DeletableProduct): Promise<boolean> {
        const confirmed = await confirm({
            title: `Delete "${product.name}"?`,
            message: "All its versions and their stock history are removed. This cannot be undone.",
            confirmLabel: "Delete product",
            tone: "danger",
        });
        if (!confirmed) return false;

        try {
            await deleteProduct.mutateAsync([product.id]);
            return true;
        } catch (caught) {
            await explainRefusal(product, caught);
            return false;
        }
    }

    async function explainRefusal(product: DeletableProduct, caught: unknown) {
        const hasOrders = caught instanceof ApiError && caught.status === 409;
        if (hasOrders && product.status === "PUBLISHED") {
            const hide = await confirm({
                title: `"${product.name}" cannot be deleted`,
                message:
                    "It has orders, and orders keep a record of what was sold. Save it as a draft to hide it from the shop instead. Its orders stay as they are.",
                confirmLabel: "Save as draft",
                cancelLabel: "Close",
                tone: "warning",
            });
            if (hide) await hideProduct.mutateAsync([product.id]).catch(() => undefined);
            return;
        }
        await confirm({
            title: hasOrders
                ? `"${product.name}" cannot be deleted`
                : `"${product.name}" was not deleted`,
            message: hasOrders
                ? "It has orders, so it stays in your records. It is already a draft, so customers cannot see it."
                : errorMessage(caught),
            confirmLabel: "OK",
            cancelLabel: null,
            tone: "warning",
        });
    }

    const deletingId = deleteProduct.isPending ? (deleteProduct.variables?.[0] ?? null) : null;
    return { remove, deletingId, isDeleting: deleteProduct.isPending };
}
