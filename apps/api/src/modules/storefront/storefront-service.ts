import { cloudinaryConfig, isCloudinaryConfigured } from "../../lib/cloudinary.js";
import { errors } from "../../lib/errors.js";
import { imageUrl } from "../media/media-service.js";
import { currentWatermark } from "../media/media-renditions.js";
import { prisma } from "../../lib/prisma.js";
import { variantLabel } from "../orders/order-shapes.js";
import { DEFAULT_TRUST_ITEMS, type TrustItem } from "../settings/settings-schemas.js";
import {
    cardSelect,
    showroomProduct,
    styleSelect,
    toPublicVariant,
    toStyle,
    toStyleCard,
    visibleProduct,
    type MediaContext,
} from "./storefront-shapes.js";
import type { VariantOption } from "../catalogue/catalogue-schemas.js";

export async function mediaContext(): Promise<MediaContext> {
    return {
        watermark: await currentWatermark(),
        config: isCloudinaryConfigured() ? cloudinaryConfig() : null,
    };
}

/**
 * Name, logo, contacts, the trust strip, the categories that have styles in
 * the showroom and how many styles it has: everything the shop's pages show about it.
 */
export async function getShopInfo(now = new Date()) {
    const [shop, categories, styleCount] = await Promise.all([
        prisma.store.findUnique({
            where: { singleton: true },
            select: {
                name: true,
                tagline: true,
                whatsappPhone: true,
                contactPhone: true,
                contactEmail: true,
                address: true,
                instagramHandle: true,
                tiktokHandle: true,
                logoPublicId: true,
                trustItems: true,
            },
        }),
        prisma.category.findMany({
            where: { products: { some: showroomProduct(now) } },
            select: { name: true, slug: true },
            orderBy: { name: "asc" },
        }),
        prisma.product.count({ where: showroomProduct(now) }),
    ]);
    if (!shop) throw errors.notFound();
    const { logoPublicId, trustItems, ...rest } = shop;
    const saved = trustItems as TrustItem[];
    return {
        ...rest,
        logoUrl: logoPublicId && isCloudinaryConfigured() ? imageUrl(logoPublicId, 600) : null,
        trustItems: (saved.length ? saved : DEFAULT_TRUST_ITEMS)
            .filter((item) => item.enabled)
            .map(({ icon, title, text }) => ({ icon, title, text })),
        categories,
        styleCount,
    };
}

/** One style with everything its showroom view needs. Drafts and scheduled products are a 404. */
export async function getStyle(slug: string, now = new Date()) {
    const row = await prisma.product.findFirst({
        where: { slug, ...visibleProduct(now) },
        select: styleSelect,
    });
    if (!row) throw errors.notFound();
    return toStyle(row, await mediaContext());
}

/**
 * Current price and stock of the versions in a shopper's bag. Versions no
 * longer on sale are left out; the bag marks them unavailable.
 */
export async function getBagItems(variantIds: string[], now = new Date()) {
    const rows = await prisma.productVariant.findMany({
        where: { id: { in: variantIds }, isActive: true, product: visibleProduct(now) },
        select: {
            id: true,
            options: true,
            priceKobo: true,
            compareAtPriceKobo: true,
            isDefault: true,
            onHand: true,
            reserved: true,
            product: { select: cardSelect },
        },
    });
    const ctx = await mediaContext();
    return rows.map(({ product, ...variant }) => {
        const card = toStyleCard(product, ctx);
        return {
            ...toPublicVariant(variant),
            label: variantLabel(variant.options as VariantOption[]),
            style: { slug: card.slug, name: card.name, imageUrl: card.imageUrl },
        };
    });
}
