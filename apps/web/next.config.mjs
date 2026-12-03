/**
 * Baseline headers for every route. A full CSP (with nonces) is planned
 * for Phase 10 (ADR-012); these cover clickjacking and MIME sniffing now.
 */
const securityHeaders = [
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
    // e2e runs build into their own folder (playwright.config.ts), so they never
    // overwrite the .next a running `next dev` uses.
    distDir: process.env.NEXT_DIST_DIR || ".next",
    poweredByHeader: false,
    experimental: {
        useTypeScriptCli: true,
    },
    async headers() {
        return [{ source: "/:path*", headers: securityHeaders }];
    },
};

export default nextConfig;
