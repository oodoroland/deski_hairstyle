import { prisma } from "../../lib/prisma.js";
import {
    cloudinaryConfig,
    isCloudinaryConfigured,
    signedDeliveryUrl,
    type CloudinaryConfig,
} from "../../lib/cloudinary.js";

/**
 * The versions of each photo and video the shop serves (ADR-023). The same
 * strings are asked for at upload (eager) and at delivery, so Cloudinary
 * reuses what it already made. Every customer-facing version carries the
 * watermark from Settings and videos are silent (ac_none).
 */
export type Watermark = {
    watermarkEnabled: boolean;
    watermarkPosition: "TOP_LEFT" | "TOP_RIGHT" | "BOTTOM_LEFT" | "BOTTOM_RIGHT" | "CENTER";
    watermarkSize: number;
    watermarkOpacity: number;
    logoPublicId: string | null;
};

const GRAVITY: Record<Watermark["watermarkPosition"], string> = {
    TOP_LEFT: "north_west",
    TOP_RIGHT: "north_east",
    BOTTOM_LEFT: "south_west",
    BOTTOM_RIGHT: "south_east",
    CENTER: "center",
};

/** The logo as an overlay, sized relative to the media. None without a logo. */
export function watermarkLayer(w: Watermark): string | null {
    if (!w.watermarkEnabled || !w.logoPublicId) return null;
    const logo = w.logoPublicId.replace(/\//g, ":");
    const size = (w.watermarkSize / 100).toFixed(2);
    const gravity = GRAVITY[w.watermarkPosition];
    const offset = gravity === "center" ? "" : ",x_24,y_24";
    return `l_${logo},fl_relative,w_${size},o_${w.watermarkOpacity}/fl_layer_apply,g_${gravity}${offset}`;
}

const withMark = (base: string, w: Watermark) =>
    [base, watermarkLayer(w)].filter(Boolean).join("/");

export const renditions = {
    /** Dashboard grid: small, no watermark (the owner's own view). */
    imageThumb: () => "c_fill,w_240,h_300,g_auto,f_auto,q_auto",
    videoThumb: () => "so_0,c_fill,w_240,h_300,g_center,q_auto,f_jpg",
    /** Shop cards (similar styles, cart): small, still, watermarked. */
    imageCard: (w: Watermark) => withMark("c_fill,w_480,h_600,g_auto,f_auto,q_auto", w),
    videoCard: (w: Watermark) => withMark("so_0,c_fill,w_480,h_600,g_center,q_auto,f_jpg", w),
    /** Link previews in chats: square and small, as WhatsApp drops large previews. */
    imagePreview: (w: Watermark) => withMark("c_fill,w_800,h_800,g_auto,q_auto,f_jpg", w),
    videoPreview: (w: Watermark) => withMark("so_0,c_fill,w_800,h_800,g_center,q_auto,f_jpg", w),
    /** What customers see. */
    imageDisplay: (w: Watermark) => withMark("c_limit,w_1080,f_auto,q_auto", w),
    /** 720p is plenty on a phone and kind to mobile data. */
    videoStream: (w: Watermark) => withMark("ac_none,c_limit,w_720,q_auto,vc_auto,f_mp4", w),
    /** Shown at once while the video loads, and where video should not play. */
    videoPoster: (w: Watermark) => withMark("so_0,c_limit,w_720,q_auto,f_jpg", w),
    /**
     * For WhatsApp and Instagram statuses: vertical 9:16, padded with a blurred
     * copy of itself, sound kept (a status usually wants the music).
     */
    videoStatus: (w: Watermark) =>
        withMark("c_pad,w_720,h_1280,b_blurred:400:15,q_auto,vc_auto,f_mp4", w),
    /** A photo product's status: the photo, with name, price and the shop link on it. */
    imageStatusCard: (w: Watermark, text: StatusText) =>
        [
            withMark("c_fill,w_1080,h_1920,g_auto,q_auto,f_jpg", w),
            textLayer(text.name, 64, "bold", "000000b3", "g_south,y_330", 960),
            ...(text.price ? [textLayer(text.price, 88, "bold", "d0145ee6", "g_south,y_200")] : []),
            textLayer(text.link, 40, "normal", "000000b3", "g_south,y_110", 1000),
        ].join("/"),
};

export type StatusText = { name: string; price: string | null; link: string };

/**
 * Cloudinary text overlays: the text is URL-encoded, then URL delimiters
 * (, / : ? # & = + ; @ $ %) are escaped a second time. Otherwise Cloudinary
 * reads them as part of the URL: a single-escaped colon, for one, breaks the
 * URL signature (verified on the real account). Spaces either side pad the
 * dark box. Noto Sans has the naira sign.
 */
export function encodeOverlayText(text: string): string {
    return encodeURIComponent(` ${text} `)
        .replace(/[!'()*]/g, (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`)
        .replace(/%(2C|2F|3A|3F|23|26|3D|2B|3B|40|24|25)/gi, "%25$1");
}

function textLayer(
    text: string,
    size: number,
    weight: "bold" | "normal",
    background: string,
    placement: string,
    maxWidth?: number,
) {
    const style = weight === "bold" ? `Noto%20Sans_${size}_bold` : `Noto%20Sans_${size}`;
    // Long text wraps within maxWidth; anchored at the bottom, it grows upwards.
    const wrap = maxWidth ? `,c_fit,w_${maxWidth}` : "";
    return `l_text:${style}:${encodeOverlayText(text)},co_white,b_rgb:${background}${wrap}/fl_layer_apply,${placement}`;
}

export function currentWatermark(): Promise<Watermark> {
    return prisma.store.findUniqueOrThrow({
        where: { singleton: true },
        select: {
            watermarkEnabled: true,
            watermarkPosition: true,
            watermarkSize: true,
            watermarkOpacity: true,
            logoPublicId: true,
        },
    });
}

type MediaForUrls = { kind: "IMAGE" | "VIDEO"; publicId: string };

/** A dashboard thumbnail (no watermark), or null while uploads are switched off. */
export function thumbUrl(media: MediaForUrls): string | null {
    if (!isCloudinaryConfigured()) return null;
    const config = cloudinaryConfig();
    return media.kind === "IMAGE"
        ? signedDeliveryUrl(config, "image", renditions.imageThumb(), media.publicId)
        : signedDeliveryUrl(config, "video", renditions.videoThumb(), media.publicId);
}

/** Signed URLs for one item: thumbnail, the main version and, for videos, the still frame. */
export function mediaUrls(
    media: MediaForUrls,
    w: Watermark,
    config: CloudinaryConfig = cloudinaryConfig(),
) {
    const sign = (type: "image" | "video", t: string) =>
        signedDeliveryUrl(config, type, t, media.publicId);
    if (media.kind === "IMAGE") {
        return {
            thumbUrl: sign("image", renditions.imageThumb()),
            url: sign("image", renditions.imageDisplay(w)),
            posterUrl: null,
        };
    }
    return {
        thumbUrl: sign("video", renditions.videoThumb()),
        url: sign("video", renditions.videoStream(w)),
        posterUrl: sign("video", renditions.videoPoster(w)),
    };
}

/** A watermarked still for a shop card: the photo, or the video's first frame. */
export function cardUrl(media: MediaForUrls, w: Watermark, config: CloudinaryConfig): string {
    return media.kind === "IMAGE"
        ? signedDeliveryUrl(config, "image", renditions.imageCard(w), media.publicId)
        : signedDeliveryUrl(config, "video", renditions.videoCard(w), media.publicId);
}

/** The square still a chat app shows when the product's link is pasted. */
export function previewUrl(media: MediaForUrls, w: Watermark, config: CloudinaryConfig): string {
    return media.kind === "IMAGE"
        ? signedDeliveryUrl(config, "image", renditions.imagePreview(w), media.publicId)
        : signedDeliveryUrl(config, "video", renditions.videoPreview(w), media.publicId);
}
