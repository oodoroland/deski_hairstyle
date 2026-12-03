import { expect, test } from "@playwright/test";
import { productWithStock } from "./order-helpers";
import { openStep, signIn } from "./owner";

/**
 * Phase 6 shopper journey: the home page leads into the grid; a shared style's back link opens the grid;
 * a shared style opens with its price, goes into the bag, and the bag sends
 * the order to the shop on WhatsApp. The shopper has no session: shop pages are public. Swapping
 * styles in place is covered by showroom.test.tsx (it needs styles with media).
 */
test("a shopper opens a style, adds it to the bag and sends the order", async ({
    page,
    browser,
}) => {
    const run = Date.now().toString(36);
    const name = `Shop Wave ${run}`;
    await signIn(page, { next: "/dashboard/settings" });
    const business = page.getByRole("region", { name: "Business" });
    await business.getByLabel("WhatsApp number").fill("0803 999 0000");
    await business.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByRole("region", { name: "Notifications" })).toContainText("saved");
    await productWithStock(page, name, "3");

    const shopper = await browser.newPage();
    // The home page leads into the grid.
    await shopper.goto("/");
    await expect(shopper.getByRole("heading", { level: 1 })).toBeVisible();
    await shopper.getByRole("main").getByRole("link", { name: "Explore styles" }).click();
    await expect(shopper).toHaveURL(/\/styles$/);

    // A shared link opens the style; its back link opens the grid (the grid's
    // list is cached for a minute, so a style made seconds ago may not be on it yet).
    await shopper.goto(`/styles/shop-wave-${run}`);
    await shopper.getByRole("main").getByRole("link", { name: "All styles", exact: true }).click();
    await expect(shopper).toHaveURL(/\/styles$/);
    await expect(shopper.getByRole("heading", { level: 2, name: /All styles/ })).toBeVisible();

    await shopper.goto(`/styles/shop-wave-${run}`);
    await expect(shopper.getByRole("heading", { level: 1, name })).toBeVisible();
    await expect(shopper).toHaveTitle(new RegExp(name));
    await expect(shopper.locator('meta[property="og:title"]')).toHaveAttribute("content", name);
    await expect(shopper.getByText("In stock")).toBeVisible();

    await shopper.getByRole("button", { name: "Add to bag" }).click();
    await expect(
        shopper.getByRole("status").filter({ hasText: "Added to your bag" }),
    ).toBeVisible();
    await expect(shopper.getByRole("button", { name: "Bag, 1 item" })).toBeVisible();
    await shopper.getByRole("button", { name: "Buy now" }).click();

    const bag = shopper.getByRole("dialog", { name: "Your bag" });
    await expect(bag.getByRole("link", { name })).toBeVisible();
    await expect(bag.getByLabel(`Quantity of ${name}`)).toContainText("2");
    await expect(bag).toContainText("₦20,000");
    const send = bag.getByRole("link", { name: "Send order on WhatsApp" });
    const href = new URL((await send.getAttribute("href"))!);
    expect(href.origin + href.pathname).toBe("https://wa.me/2348039990000");
    expect(href.searchParams.get("text")).toContain(`2 x ${name} (₦20,000)`);

    // The bag outlives a reload.
    await shopper.reload();
    await expect(shopper.getByRole("button", { name: "Bag, 2 items" })).toBeVisible();
});

test("a draft style is not found", async ({ page }) => {
    const run = Date.now().toString(36);
    const name = `Shop Draft ${run}`;
    await signIn(page, { next: "/dashboard/products/new" });
    await page.getByLabel("Product name").fill(name);
    await openStep(page, "Price & Stock");
    await page.getByLabel("Price (₦)", { exact: true }).fill("10,000");
    await page.getByRole("radio", { name: "Save as draft" }).check();
    await page.getByRole("button", { name: "Save Draft" }).click();
    await expect(page.getByRole("heading", { name })).toBeVisible();

    await page.context().clearCookies();
    const response = await page.goto(`/styles/shop-draft-${run}`);
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "This style is not available" })).toBeVisible();
});
