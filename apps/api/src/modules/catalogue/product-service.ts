import { destroyInBackground } from "../../lib/cloudinary-admin.js";
import { errors } from "../../lib/errors.js";
import { prisma } from "../../lib/prisma.js";
import {
    isForeignKeyViolation,
    isRecordNotFound,
    isUniqueViolation,
} from "../../lib/prisma-errors.js";
import { PUBLISH_AT_MESSAGE, type ProductCreate, type ProductUpdate } from "./catalogue-schemas.js";
import { productDetailSelect, toProductDetail } from "./product-shapes.js";
import { recordOpeningStock } from "../inventory/inventory-service.js";
import { optionsKey } from "./options-key.js";
import { alignOptions, definitionsFrom } from "./product-options.js";
import { generateSku } from "./sku.js";
import { slugify } from "./slug.js";

/** Maps constraint failures shared by product writes. */
export function productWriteError(error: unknown): never {
    if (isRecordNotFound(error)) throw errors.notFound();
    if (isUniqueViolation(error, "slug")) {
        throw errors.conflict("A product with this name already exists.");
    }
    if (isUniqueViolation(error, "optionsKey")) {
        throw errors.conflict("Another variant of this product already has these options.");
    }
    if (isUniqueViolation(error, "sku")) throw errors.conflict("This SKU is already in use.");
    if (isForeignKeyViolation(error))
        throw errors.validation({ categoryId: "Category not found." });
    throw error;
}

export async function getProduct(id: string) {
    const row = await prisma.product.findUnique({ where: { id }, select: productDetailSelect });
    if (!row) throw errors.notFound();
    return toProductDetail(row);
}

/**
 * Creates the product and all its variants in one transaction, so a failure
 * (e.g. a taken SKU) leaves nothing behind. Variants keep the order given;
 * defaultIndex picks the default.
 */
export async function createProduct({ variants, defaultIndex, ...product }: ProductCreate) {
    // The schema checked every variant has the same option names, so alignment cannot fail.
    const definitions = definitionsFrom(variants.map((variant) => variant.options));
    const row = await prisma
        .$transaction(async (tx) => {
            const created = await tx.product.create({
                data: { ...product, slug: slugify(product.name), options: definitions },
                select: { id: true },
            });
            // Variants are listed by createdAt; 1 ms apart keeps the order they were given.
            const startedAt = Date.now();
            for (const [index, { openingStock, ...variant }] of variants.entries()) {
                const sku = variant.sku ?? (await generateSku(tx, product.name));
                const options = alignOptions(definitions, variant.options)!;
                const { id } = await tx.productVariant.create({
                    data: {
                        ...variant,
                        options,
                        optionsKey: optionsKey(options),
                        sku,
                        productId: created.id,
                        isDefault: index === defaultIndex,
                        createdAt: new Date(startedAt + index),
                    },
                    select: { id: true },
                });
                await recordOpeningStock(tx, id, openingStock);
            }
            return tx.product.findUniqueOrThrow({
                where: { id: created.id },
                select: productDetailSelect,
            });
        })
        .catch(productWriteError);
    return toProductDetail(row);
}

/**
 * Status and publish date are checked as they will be stored, since either may
 * be omitted. Moving to draft clears any schedule.
 */
export async function updateProduct(id: string, input: ProductUpdate) {
    const row = await prisma
        .$transaction(async (tx) => {
            const current = await tx.product.findUnique({
                where: { id },
                select: { status: true, publishAt: true },
            });
            if (!current) throw errors.notFound();

            const status = input.status ?? current.status;
            const publishAt =
                status === "DRAFT" && input.publishAt === undefined
                    ? null
                    : input.publishAt === undefined
                      ? current.publishAt
                      : input.publishAt;
            if (publishAt !== null && status !== "PUBLISHED") {
                throw errors.validation({ publishAt: PUBLISH_AT_MESSAGE });
            }
            if (input.publishAt && input.publishAt.getTime() <= Date.now()) {
                throw errors.validation({ publishAt: "Choose a time in the future." });
            }

            return tx.product.update({
                where: { id },
                data: {
                    ...input,
                    publishAt,
                    ...(input.name ? { slug: slugify(input.name) } : {}),
                },
                select: productDetailSelect,
            });
        })
        .catch(productWriteError);
    return toProductDetail(row);
}

/** Tags already in use, most used first, for suggestions. One spelling per tag (any case). */
export async function listTags(): Promise<string[]> {
    const rows = await prisma.$queryRaw<{ tag: string }[]>`
        SELECT min(tag) AS tag
        FROM "Product", unnest("tags") AS tag
        GROUP BY lower(tag)
        ORDER BY count(*) DESC, lower(tag)
        LIMIT 100`;
    return rows.map((row) => row.tag);
}

/** Variants go with it. From Phase 3, products with orders are protected by foreign keys. */
/** Only before anything was ordered: orders keep pointing at their variants. */
export async function deleteProduct(id: string) {
    const media = await prisma.productMedia.findMany({
        where: { productId: id },
        select: { kind: true, publicId: true },
    });
    await prisma.product.delete({ where: { id } }).catch((error: unknown) => {
        if (isForeignKeyViolation(error)) {
            throw errors.conflict(
                "This product has orders, so it cannot be deleted. Save it as a draft to hide it from the shop.",
            );
        }
        return productWriteError(error);
    });
    // Rows went with the product (cascade); the files are removed too, best effort.
    destroyInBackground(
        media.map((item) => ({
            resourceType: item.kind === "VIDEO" ? "video" : "image",
            publicId: item.publicId,
        })),
    );
}
