import { fileURLToPath } from "node:url";

const isProduction = process.env.NODE_ENV === "production";

/**
 * Where the page may load from: itself, the API, and Cloudinary (photos,
 * videos, and the dashboard's direct uploads). Production builds only: the
 * dev server needs eval. Inline scripts stay allowed because Next.js inlines
 * its own; nonces would make every page dynamic (ADR-012).
 */
function contentSecurityPolicy() {
    const api = process.env.NEXT_PUBLIC_API_URL
        ? new URL(process.env.NEXT_PUBLIC_API_URL).origin
        : "";
    const media = "https://res.cloudinary.com";
    return [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline'",
        "style-src 'self' 'unsafe-inline'",
        `img-src 'self' data: blob: ${media}`,
        `media-src 'self' blob: ${media}`,
        "font-src 'self'",
        `connect-src 'self' ${api} https://api.cloudinary.com`,
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "frame-ancestors 'none'",
    ].join("; ");
}

/** Headers for every route. HSTS is set by the reverse proxy. */
const securityHeaders = [
    { key: "X-Frame-Options", value: "DENY" },
    {
        key: "Content-Security-Policy",
        value: isProduction ? contentSecurityPolicy() : "frame-ancestors 'none'",
    },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
    // e2e runs build into their own folder (playwright.config.ts), so they never
    // overwrite the .next a running `next dev` uses.
    distDir: process.env.NEXT_DIST_DIR || ".next",
    // The Docker image sets NEXT_OUTPUT=standalone: a server with only the files
    // it needs. Traced from the repo root, as pnpm keeps packages there.
    output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
    outputFileTracingRoot: fileURLToPath(new URL("../../", import.meta.url)),
    poweredByHeader: false,
    experimental: {
        useTypeScriptCli: true,
    },
    async headers() {
        return [{ source: "/:path*", headers: securityHeaders }];
    },
};

export default nextConfig;
