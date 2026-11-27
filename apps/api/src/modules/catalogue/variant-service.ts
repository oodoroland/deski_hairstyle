import type { Prisma } from "../../generated/prisma/client.js";
import { errors } from "../../lib/errors.js";
import { prisma } from "../../lib/prisma.js";
import {
    COMPARE_AT_PRICE_MESSAGE,
    type VariantInput,
    type VariantOption,
    type VariantUpdate,
} from "./catalogue-schemas.js";
import { productWriteError } from "./product-service.js";
import { optionsKey, toVariant, variantSelect } from "./product-shapes.js";
import { generateSku } from "./sku.js";

/**
 * Locks the product row so variant writes for one product run one at a time.
 * That makes the duplicate-options check and the default switch race-free.
 */
async function lockProduct(tx: Prisma.TransactionClient, productId: string) {
    const [product] = await tx.$queryRaw<{ name: string }[]>`
        SELECT name FROM "Product" WHERE id = ${productId}::uuid FOR UPDATE`;
    if (!product) throw errors.notFound();
    return product;
}

async function assertUniqueOptions(
    tx: Prisma.TransactionClient,
    productId: string,
    options: VariantOption[],
    exceptVariantId?: string,
) {
    const siblings = await tx.productVariant.findMany({
        where: { productId, ...(exceptVariantId ? { id: { not: exceptVariantId } } : {}) },
        select: { options: true },
    });
    const key = optionsKey(options);
    if (siblings.some((s) => optionsKey(s.options as VariantOption[]) === key)) {
        throw errors.conflict("Another variant of this product already has these options.");
    }
}

export async function addVariant(productId: string, input: VariantInput) {
    const row = await prisma
        .$transaction(async (tx) => {
            const product = await lockProduct(tx, productId);
            await assertUniqueOptions(tx, productId, input.options);
            const sku = input.sku ?? (await generateSku(tx, product.name));
            return tx.productVariant.create({
                data: { ...input, sku, productId },
                select: variantSelect,
            });
        })
        .catch(productWriteError);
    return toVariant(row);
}

/**
 * Rules: the default variant stays active; only an active variant can become
 * the default; making one the default clears the previous default; an old
 * price stays above the price.
 */
export async function updateVariant(productId: string, variantId: string, input: VariantUpdate) {
    const row = await prisma
        .$transaction(async (tx) => {
            await lockProduct(tx, productId);
            const current = await tx.productVariant.findFirst({
                where: { id: variantId, productId },
                select: {
                    isDefault: true,
                    isActive: true,
                    priceKobo: true,
                    compareAtPriceKobo: true,
                },
            });
            if (!current) throw errors.notFound();

            // Either price may be omitted, so check the pair as it will be stored.
            const price = input.priceKobo ?? current.priceKobo;
            const compareAt =
                input.compareAtPriceKobo === undefined
                    ? current.compareAtPriceKobo
                    : input.compareAtPriceKobo;
            if (compareAt !== null && compareAt <= price) {
                throw errors.validation({ compareAtPriceKobo: COMPARE_AT_PRICE_MESSAGE });
            }

            const willBeDefault = input.isDefault ?? current.isDefault;
            const willBeActive = input.isActive ?? current.isActive;
            if (willBeDefault && !willBeActive) {
                throw errors.conflict(
                    current.isDefault
                        ? "Choose another default variant before deactivating this one."
                        : "Activate this variant before making it the default.",
                );
            }
            if (input.options) await assertUniqueOptions(tx, productId, input.options, variantId);
            if (input.isDefault && !current.isDefault) {
                await tx.productVariant.updateMany({
                    where: { productId, isDefault: true },
                    data: { isDefault: false },
                });
            }
            return tx.productVariant.update({
                where: { id: variantId },
                data: input,
                select: variantSelect,
            });
        })
        .catch(productWriteError);
    return toVariant(row);
}
