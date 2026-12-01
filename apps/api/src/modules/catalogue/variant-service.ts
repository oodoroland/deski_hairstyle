import type { Prisma } from "../../generated/prisma/client.js";
import { errors } from "../../lib/errors.js";
import { prisma } from "../../lib/prisma.js";
import {
    COMPARE_AT_PRICE_MESSAGE,
    MAX_OPTIONS_PER_VARIANT,
    type OptionAdd,
    type VariantInput,
    type VariantOption,
    type VariantUpdate,
} from "./catalogue-schemas.js";
import { productWriteError } from "./product-service.js";
import { optionsKey } from "./options-key.js";
import { alignOptions, nextDefinitions, type OptionDefinition } from "./product-options.js";
import {
    productDetailSelect,
    toProductDetail,
    toVariant,
    variantSelect,
} from "./product-shapes.js";
import { recordOpeningStock } from "../inventory/inventory-service.js";
import { generateSku } from "./sku.js";

type LockedProduct = { name: string; options: OptionDefinition[] };

/**
 * Locks the product row so variant writes for one product run one at a time:
 * the default switch and the product's option list stay consistent.
 */
async function lockProduct(tx: Prisma.TransactionClient, productId: string) {
    const [product] = await tx.$queryRaw<LockedProduct[]>`
        SELECT name, options FROM "Product" WHERE id = ${productId}::uuid FOR UPDATE`;
    if (!product) throw errors.notFound();
    return product;
}

/** The variant's options in the product's order, or a 400 naming the options it needs. */
function alignedOptions(product: LockedProduct, options: VariantOption[]) {
    const aligned = alignOptions(product.options, options);
    if (!aligned) {
        const names = product.options.map((definition) => definition.name).join(", ");
        throw errors.validation({
            options: names
                ? `Choose a value for each option: ${names}.`
                : "This product has no options.",
        });
    }
    return { options: aligned, optionsKey: optionsKey(aligned) };
}

/**
 * After any variant write: the product's options follow its variants (new
 * values added, unused ones dropped), and the list's "Updated" column moves.
 */
async function syncProduct(
    tx: Prisma.TransactionClient,
    productId: string,
    product: LockedProduct,
) {
    const variants = await tx.productVariant.findMany({
        where: { productId },
        select: { options: true },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    });
    const options = nextDefinitions(
        product.options,
        variants.map((variant) => variant.options as VariantOption[]),
    );
    await tx.product.update({ where: { id: productId }, data: { options, updatedAt: new Date() } });
}

export async function addVariant(productId: string, input: VariantInput) {
    const row = await prisma
        .$transaction(async (tx) => {
            const product = await lockProduct(tx, productId);
            if (product.options.length === 0) {
                throw errors.conflict(
                    "This product has a single version. Add an option (e.g. Length) first, so the variants can be told apart.",
                );
            }
            const { openingStock, ...data } = input;
            const sku = data.sku ?? (await generateSku(tx, product.name));
            const created = await tx.productVariant.create({
                data: { ...data, ...alignedOptions(product, data.options), sku, productId },
                select: variantSelect,
            });
            const onHand = await recordOpeningStock(tx, created.id, openingStock);
            await syncProduct(tx, productId, product);
            return { ...created, onHand };
        })
        .catch(productWriteError);
    return toVariant(row);
}

/**
 * Rules: the default variant stays active; only an active variant can become
 * the default; making one the default clears the previous default; an old
 * price stays above the price; options match the product's.
 */
export async function updateVariant(productId: string, variantId: string, input: VariantUpdate) {
    const row = await prisma
        .$transaction(async (tx) => {
            const product = await lockProduct(tx, productId);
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
            const { options, ...changes } = input;
            if (input.isDefault && !current.isDefault) {
                await tx.productVariant.updateMany({
                    where: { productId, isDefault: true },
                    data: { isDefault: false },
                });
            }
            const updated = await tx.productVariant.update({
                where: { id: variantId },
                data: { ...changes, ...(options ? alignedOptions(product, options) : {}) },
                select: variantSelect,
            });
            await syncProduct(tx, productId, product);
            return updated;
        })
        .catch(productWriteError);
    return toVariant(row);
}

/**
 * A new option for a product that has variants already: every variant gets the
 * same value (e.g. Colour: Natural black). This is also how a single-version
 * product starts having versions.
 */
export async function addOption(productId: string, { name, value }: OptionAdd) {
    const row = await prisma
        .$transaction(async (tx) => {
            const product = await lockProduct(tx, productId);
            if (product.options.some((o) => o.name.toLowerCase() === name.toLowerCase())) {
                throw errors.validation({ name: `This product already has a ${name} option.` });
            }
            if (product.options.length >= MAX_OPTIONS_PER_VARIANT) {
                throw errors.validation({ name: `At most ${MAX_OPTIONS_PER_VARIANT} options.` });
            }
            const variants = await tx.productVariant.findMany({
                where: { productId },
                select: { id: true, options: true },
            });
            for (const variant of variants) {
                const options = [...(variant.options as VariantOption[]), { name, value }];
                await tx.productVariant.update({
                    where: { id: variant.id },
                    data: { options, optionsKey: optionsKey(options) },
                });
            }
            await tx.product.update({
                where: { id: productId },
                data: { options: [...product.options, { name, values: [value] }] },
            });
            return tx.product.findUniqueOrThrow({
                where: { id: productId },
                select: productDetailSelect,
            });
        })
        .catch(productWriteError);
    return toProductDetail(row);
}
