import { env } from "./env.js";
import { logger } from "./logger.js";

type ShopRefresher = { url: string; secret: string };

const TIMEOUT_MS = 5_000;

/**
 * Tells the web shop to drop its cached copy of the shop's data, so the next
 * page a shopper opens shows the change. Called after anything the shop shows
 * has changed. Never throws and never delays the change itself: if the web
 * cannot be reached, its cache timer still catches up within a minute or so.
 */
export function refreshShop(): Promise<void> {
    if (!env.SHOP_REVALIDATE_URL || !env.REVALIDATE_SECRET) return Promise.resolve();
    return sendRefresh({ url: env.SHOP_REVALIDATE_URL, secret: env.REVALIDATE_SECRET });
}

export async function sendRefresh({ url, secret }: ShopRefresher): Promise<void> {
    try {
        const response = await fetch(url, {
            method: "POST",
            headers: { Authorization: `Bearer ${secret}` },
            signal: AbortSignal.timeout(TIMEOUT_MS),
        });
        if (!response.ok) {
            logger.warn({ status: response.status }, "Shop cache refresh was refused");
        }
    } catch (error) {
        logger.warn({ err: error }, "Shop cache refresh failed");
    }
}
