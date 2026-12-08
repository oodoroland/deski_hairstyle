import type { Prisma } from "../../generated/prisma/client.js";
import type { CloudinaryConfig } from "../../lib/cloudinary.js";
import type { VariantOption } from "../catalogue/catalogue-schemas.js";
import type { OptionDefinition } from "../catalogue/product-options.js";
import { cardUrl, mediaUrls, previewUrl, type Watermark } from "../media/media-renditions.js";
import { coverId } from "../media/product-media-service.js";

/**
 * What the public shop may see. Every public response is built from these
 * selects and mappers, so cost prices, stock counts, SKUs, tags and drafts
 * never leave the API (storefront.test.ts checks the exact keys).
 */

/** Published, and the publish time (if any) has passed. */
export function visibleProduct(now: Date): Prisma.ProductWhereInput {
    return { status: "PUBLISHED", OR: [{ publishAt: null }, { publishAt: { lte: now } }] };
}

/** What the showroom lists: visible, with a version on sale. */
export function showroomProduct(now: Date): Prisma.ProductWhereInput {
    return { ...visibleProduct(now), variants: { some: { isActive: true } } };
}

const publicVariantSelect = {
    id: true,
    options: true,
    priceKobo: true,
    compareAtPriceKobo: true,
    isDefault: true,
    onHand: true,
    reserved: true,
} satisfies Prisma.ProductVariantSelect;

const publicMediaSelect = {
    id: true,
    kind: true,
    status: true,
    publicId: true,
    label: true,
    width: true,
    height: true,
    durationSec: true,
} satisfies Prisma.ProductMediaSelect;

const activeVariants = {
    where: { isActive: true },
    select: publicVariantSelect,
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
} satisfies Prisma.Product$variantsArgs;

/** Only finished media: a video still converting is left out until it is ready. */
const readyMedia = {
    where: { status: "READY" },
    select: publicMediaSelect,
    orderBy: { position: "asc" },
} satisfies Prisma.Product$mediaArgs;

export const styleSelect = {
    id: true,
    slug: true,
    name: true,
    description: true,
    features: true,
    options: true,
    categoryId: true,
    category: { select: { name: true, slug: true } },
    variants: activeVariants,
    media: readyMedia,
} satisfies Prisma.ProductSelect;

export const cardSelect = {
    id: true,
    slug: true,
    name: true,
    options: true,
    createdAt: true,
    variants: activeVariants,
    media: readyMedia,
} satisfies Prisma.ProductSelect;

type VariantRow = Prisma.ProductVariantGetPayload<{ select: typeof publicVariantSelect }>;
type MediaRow = Prisma.ProductMediaGetPayload<{ select: typeof publicMediaSelect }>;
type StyleRow = Prisma.ProductGetPayload<{ select: typeof styleSelect }>;
type CardRow = Prisma.ProductGetPayload<{ select: typeof cardSelect }>;

/** Media URLs need Cloudinary; without it the shop shows text only. */
export type MediaContext = { watermark: Watermark; config: CloudinaryConfig | null };

/** A yes or no only: the count of pieces in stock is the shop's business. */
const inStock = (variant: VariantRow) => variant.onHand - variant.reserved > 0;

export function priceRange(variants: VariantRow[]) {
    if (!variants.length) return null;
    const prices = variants.map((variant) => variant.priceKobo);
    return { minKobo: Math.min(...prices), maxKobo: Math.max(...prices) };
}

/**
 * The crossed-out old price on a card: the cheapest version's, when the owner
 * set one. It sits beside the card's price, which is that same version's.
 */
function compareAtPrice(variants: VariantRow[]): number | null {
    const [first, ...rest] = variants;
    if (!first) return null;
    const cheapest = rest.reduce((low, v) => (v.priceKobo < low.priceKobo ? v : low), first);
    const was = cheapest.compareAtPriceKobo;
    return was !== null && was > cheapest.priceKobo ? was : null;
}

export function toPublicVariant(variant: VariantRow) {
    return {
        id: variant.id,
        options: variant.options as VariantOption[],
        priceKobo: variant.priceKobo,
        compareAtPriceKobo: variant.compareAtPriceKobo,
        isDefault: variant.isDefault,
        inStock: inStock(variant),
    };
}

function toPublicMedia(media: MediaRow, ctx: MediaContext & { config: CloudinaryConfig }) {
    const { url, posterUrl } = mediaUrls(media, ctx.watermark, ctx.config);
    return {
        id: media.id,
        kind: media.kind,
        label: media.label,
        url,
        posterUrl,
        cardUrl: cardUrl(media, ctx.watermark, ctx.config),
        width: media.width,
        height: media.height,
        durationSec: media.durationSec,
    };
}

/** The cover first (the first video, else the first photo), then the rest in order. */
function coverFirst(media: MediaRow[]): MediaRow[] {
    const cover = coverId(media);
    return [...media].sort((a, b) => Number(b.id === cover) - Number(a.id === cover));
}

/** Option values no active variant uses are dropped, so every choice can be bought. */
function usedOptions(definitions: OptionDefinition[], variants: VariantRow[]) {
    return definitions
        .map((definition) => ({
            name: definition.name,
            values: definition.values.filter((value) =>
                variants.some((variant) =>
                    (variant.options as VariantOption[]).some(
                        (o) => o.name === definition.name && o.value === value,
                    ),
                ),
            ),
        }))
        .filter((definition) => definition.values.length > 0);
}

export function toStyle(row: StyleRow, ctx: MediaContext) {
    const { config } = ctx;
    const media = coverFirst(row.media);
    return {
        slug: row.slug,
        name: row.name,
        description: row.description,
        features: row.features,
        category: row.category,
        options: usedOptions(row.options as OptionDefinition[], row.variants),
        variants: row.variants.map(toPublicVariant),
        price: priceRange(row.variants),
        media: config ? media.map((m) => toPublicMedia(m, { ...ctx, config })) : [],
        previewImageUrl: config && media[0] ? previewUrl(media[0], ctx.watermark, config) : null,
    };
}

/** How long a style shows as new on its card. */
const NEW_DAYS = 30;
const isLength = (name: string) => name.trim().toLowerCase() === "length";

export function toStyleCard(row: CardRow, ctx: MediaContext, now = new Date()) {
    const cover = coverFirst(row.media)[0];
    const options = usedOptions(row.options as OptionDefinition[], row.variants);
    return {
        slug: row.slug,
        name: row.name,
        price: priceRange(row.variants),
        compareAtKobo: compareAtPrice(row.variants),
        inStock: row.variants.some(inStock),
        hasVideo: row.media.some((media) => media.kind === "VIDEO"),
        imageUrl: cover && ctx.config ? cardUrl(cover, ctx.watermark, ctx.config) : null,
        /** The lengths on sale, in the owner's order ("14\"", "18\""); empty without a Length option. */
        lengths: options.find((option) => isLength(option.name))?.values ?? [],
        isNew: now.getTime() - row.createdAt.getTime() < NEW_DAYS * 86_400_000,
    };
}
