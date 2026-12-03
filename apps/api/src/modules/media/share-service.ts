import {
    cloudinaryConfig,
    isCloudinaryConfigured,
    signedDeliveryUrl,
} from "../../lib/cloudinary.js";
import { env } from "../../lib/env.js";
import { errors } from "../../lib/errors.js";
import { formatNaira } from "../../lib/money.js";
import { prisma } from "../../lib/prisma.js";
import { renditions } from "./media-renditions.js";

/**
 * What the owner shares to a status for one product: a ready file, a caption
 * and the product's link. The file is the cover video in its status version,
 * else a status card made from the first photo; none without media.
 */
export async function getShareKit(productId: string, now = new Date()) {
    const product = await prisma.product.findUnique({
        where: { id: productId },
        select: {
            name: true,
            slug: true,
            status: true,
            publishAt: true,
            variants: { where: { isActive: true }, select: { priceKobo: true } },
            media: {
                select: { kind: true, status: true, publicId: true },
                orderBy: { position: "asc" },
            },
        },
    });
    if (!product) throw errors.notFound();
    const shop = await prisma.store.findUniqueOrThrow({
        where: { singleton: true },
        select: {
            storefrontUrl: true,
            whatsappPhone: true,
            watermarkEnabled: true,
            watermarkPosition: true,
            watermarkSize: true,
            watermarkOpacity: true,
            logoPublicId: true,
        },
    });

    // Until the website address is set in Settings, links point at the web app.
    const base = shop.storefrontUrl || env.WEB_ORIGIN[0]!;
    const link = `${base}/styles/${product.slug}`;
    const prices = product.variants.map((variant) => variant.priceKobo);
    const lowest = prices.length ? Math.min(...prices) : null;
    const price =
        lowest === null
            ? null
            : Math.max(...prices) > lowest
              ? `From ${formatNaira(lowest)}`
              : formatNaira(lowest);

    const caption = [
        product.name,
        price,
        `Order here: ${link}`,
        shop.whatsappPhone
            ? `Or chat with us on WhatsApp: https://wa.me/${shop.whatsappPhone.slice(1)}`
            : null,
    ]
        .filter(Boolean)
        .join("\n");

    const isPublic =
        product.status === "PUBLISHED" && (!product.publishAt || product.publishAt <= now);
    return { caption, link, isPublic, file: shareFile(product, shop, { price, link }) };
}

type ProductForFile = {
    name: string;
    slug: string;
    media: { kind: "IMAGE" | "VIDEO"; status: "PROCESSING" | "READY"; publicId: string }[];
};

function shareFile(
    product: ProductForFile,
    watermark: Parameters<typeof renditions.videoStatus>[0],
    text: { price: string | null; link: string },
) {
    if (!isCloudinaryConfigured()) return null;
    const config = cloudinaryConfig();
    const video = product.media.find((item) => item.kind === "VIDEO" && item.status === "READY");
    if (video) {
        return {
            kind: "VIDEO" as const,
            url: signedDeliveryUrl(
                config,
                "video",
                renditions.videoStatus(watermark),
                video.publicId,
            ),
            previewUrl: signedDeliveryUrl(
                config,
                "video",
                renditions.videoPoster(watermark),
                video.publicId,
            ),
            filename: `${product.slug}-status.mp4`,
            mimeType: "video/mp4",
        };
    }
    const photo = product.media.find((item) => item.kind === "IMAGE");
    if (!photo) return null;
    const card = renditions.imageStatusCard(watermark, {
        name: product.name,
        price: text.price,
        link: text.link.replace(/^https?:\/\//, ""),
    });
    const url = signedDeliveryUrl(config, "image", card, photo.publicId);
    return {
        kind: "IMAGE" as const,
        url,
        previewUrl: url,
        filename: `${product.slug}-status.jpg`,
        mimeType: "image/jpeg",
    };
}
