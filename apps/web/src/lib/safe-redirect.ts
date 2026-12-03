export const DEFAULT_AFTER_LOGIN_PATH = "/dashboard";

const PLACEHOLDER_ORIGIN = "http://deski.invalid";
const BLOCKED_PATHS = new Set(["/login"]);

/**
 * Returns a same-origin path to send the user to after sign-in.
 * Anything that could leave the site (`//evil.com`, `/\evil.com`,
 * `https://…`, `javascript:`) falls back to the dashboard.
 */
export function getSafeRedirect(
    target: string | string[] | undefined,
    fallback: string = DEFAULT_AFTER_LOGIN_PATH,
): string {
    if (typeof target !== "string" || !target.startsWith("/") || target.startsWith("//")) {
        return fallback;
    }
    // Browsers treat "\" as "/" in URLs, and control characters are stripped before parsing.
    // oxlint-disable-next-line no-control-regex -- rejecting control characters is the point
    if (/[\\\u0000-\u001f\u007f]/.test(target)) {
        return fallback;
    }

    let url: URL;
    try {
        url = new URL(target, PLACEHOLDER_ORIGIN);
    } catch {
        return fallback;
    }

    if (url.origin !== PLACEHOLDER_ORIGIN || BLOCKED_PATHS.has(url.pathname)) {
        return fallback;
    }

    return `${url.pathname}${url.search}${url.hash}`;
}
