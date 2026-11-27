import { errors } from "../../lib/errors.js";
import { prisma } from "../../lib/prisma.js";
import {
    isForeignKeyViolation,
    isRecordNotFound,
    isUniqueViolation,
} from "../../lib/prisma-errors.js";
import type { ListQuery, ProductCreate, ProductUpdate } from "./catalogue-schemas.js";
import { productDetailSelect, toProductDetail } from "./product-shapes.js";
import { generateSku } from "./sku.js";
import { slugify } from "./slug.js";

/** Maps constraint failures shared by product writes. */
export function productWriteError(error: unknown): never {
    if (isRecordNotFound(error)) throw errors.notFound();
    if (isUniqueViolation(error, "slug")) {
        throw errors.conflict("A product with this name already exists.");
    }
    if (isUniqueViolation(error, "sku")) throw errors.conflict("This SKU is already in use.");
    if (isForeignKeyViolation(error))
        throw errors.validation({ categoryId: "Category not found." });
    throw error;
}

export async function listProducts({ page, limit }: ListQuery) {
    const [total, rows] = await Promise.all([
        prisma.product.count(),
        prisma.product.findMany({
            select: {
                id: true,
                name: true,
                updatedAt: true,
                category: { select: { id: true, name: true } },
                variants: { select: { priceKobo: true, isActive: true } },
            },
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            skip: (page - 1) * limit,
            take: limit,
        }),
    ]);

    const items = rows.map(({ variants, ...product }) => {
        const prices = variants.filter((v) => v.isActive).map((v) => v.priceKobo);
        return {
            ...product,
            variantCount: variants.length,
            activeVariantCount: prices.length,
            minPriceKobo: prices.length ? Math.min(...prices) : null,
            maxPriceKobo: prices.length ? Math.max(...prices) : null,
        };
    });

    return { items, page, limit, total };
}

export async function getProduct(id: string) {
    const row = await prisma.product.findUnique({ where: { id }, select: productDetailSelect });
    if (!row) throw errors.notFound();
    return toProductDetail(row);
}

/** The first variant becomes the default. SKU generation and inserts share one transaction. */
export async function createProduct({ name, description, categoryId, variant }: ProductCreate) {
    const slug = slugify(name);
    const row = await prisma
        .$transaction(async (tx) => {
            const sku = variant.sku ?? (await generateSku(tx, name));
            return tx.product.create({
                data: {
                    name,
                    slug,
                    description,
                    categoryId,
                    variants: { create: { ...variant, sku, isDefault: true } },
                },
                select: productDetailSelect,
            });
        })
        .catch(productWriteError);
    return toProductDetail(row);
}

export async function updateProduct(id: string, input: ProductUpdate) {
    const row = await prisma.product
        .update({
            where: { id },
            data: { ...input, ...(input.name ? { slug: slugify(input.name) } : {}) },
            select: productDetailSelect,
        })
        .catch(productWriteError);
    return toProductDetail(row);
}

/** Variants go with it. From Phase 3, products with orders are protected by foreign keys. */
export async function deleteProduct(id: string) {
    await prisma.product.delete({ where: { id } }).catch(productWriteError);
}
