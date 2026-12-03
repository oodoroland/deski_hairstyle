/**
 * The shop works on Lagos time (UTC+1, no daylight saving), so "today" and
 * "this month" start at Lagos midnight whatever the server's clock zone is.
 */
const SHOP_UTC_OFFSET_MS = 60 * 60 * 1000;

export function shopDayStart(now: Date): Date {
    const local = new Date(now.getTime() + SHOP_UTC_OFFSET_MS);
    const midnight = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate());
    return new Date(midnight - SHOP_UTC_OFFSET_MS);
}

export function shopMonthStart(now: Date): Date {
    const local = new Date(now.getTime() + SHOP_UTC_OFFSET_MS);
    return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), 1) - SHOP_UTC_OFFSET_MS);
}
