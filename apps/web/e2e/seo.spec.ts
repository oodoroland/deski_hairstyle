import { expect, test } from "@playwright/test";

/**
 * What search engines and link previews read. Absolute addresses come from the
 * request's host, so they match whatever domain the shop is served on.
 */
test("robots.txt keeps crawlers out of the dashboard and points to the sitemap", async ({
    request,
    baseURL,
}) => {
    const response = await request.get("/robots.txt");
    expect(response.ok()).toBe(true);
    const body = await response.text();
    expect(body).toContain("Disallow: /dashboard");
    expect(body).toContain("Disallow: /login");
    expect(body).toContain(`Sitemap: ${baseURL}/sitemap.xml`);
});

test("the sitemap lists the shop's pages on its own domain", async ({ request, baseURL }) => {
    const response = await request.get("/sitemap.xml");
    expect(response.ok()).toBe(true);
    const body = await response.text();
    for (const path of ["/", "/styles", "/reviews"]) {
        expect(body).toContain(`<loc>${new URL(path, baseURL).href}</loc>`);
    }
    expect(body).not.toContain("/dashboard");
});

test("the home page shares with its hero photo", async ({ page, baseURL }) => {
    await page.goto("/");
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
        "content",
        `${baseURL}/home/share.jpg`,
    );
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
        "content",
        "summary_large_image",
    );
});
