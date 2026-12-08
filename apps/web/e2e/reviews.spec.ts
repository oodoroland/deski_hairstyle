import { expect, test } from "@playwright/test";
import { productWithStock, recordOrder } from "./order-helpers";
import { signIn } from "./owner";

const SHOTS = process.env.E2E_SCREENSHOTS;

/**
 * Review link (ADR-027): the owner gets a link from the order, the buyer opens
 * it with no session and sees their first name and the style they bought. A
 * second link replaces the first. Uploading needs Cloudinary, so it is covered
 * by unit tests, not here.
 */
test("owner sends a review link and the buyer opens it", async ({ page, browser }) => {
    const productName = `Review ${Date.now().toString(36)}`;
    await signIn(page, { next: "/dashboard/products/new" });
    await expect(page).toHaveURL("/dashboard/products/new");
    await productWithStock(page, productName, "3");
    await recordOrder(page, productName, 1);

    await page.getByRole("button", { name: "Get review link" }).click();
    const dialog = page.getByRole("dialog", { name: "Review link ready" });
    const link = await dialog.getByRole("textbox", { name: "Review link" }).inputValue();
    expect(link).toMatch(/\/review\/[A-Za-z0-9_-]{43}$/);
    await expect(dialog.getByRole("link", { name: /Send on WhatsApp/ })).toHaveAttribute(
        "href",
        /^https:\/\/wa\.me\/234\d+\?text=Hi%20Ada%2C/,
    );
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/owner-link.png` });

    const buyer = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const buyerPage = await buyer.newPage();
    await buyerPage.goto(new URL(link).pathname);
    await expect(buyerPage.getByRole("heading", { level: 1 })).toHaveText(
        "How did it turn out, Ada?",
    );
    await expect(buyerPage.getByText(productName)).toBeVisible();
    await expect(buyerPage.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    if (SHOTS) await buyerPage.screenshot({ path: `${SHOTS}/buyer-form.png`, fullPage: true });

    // A new link stops the old one.
    await dialog.getByRole("button", { name: "Close" }).click();
    await page.getByRole("button", { name: "Get review link" }).click();
    await expect(dialog).toBeVisible();
    await buyerPage.reload();
    await expect(
        buyerPage.getByRole("heading", { name: "This link is not working" }),
    ).toBeVisible();
    if (SHOTS) await buyerPage.screenshot({ path: `${SHOTS}/buyer-closed.png` });
    await buyer.close();
});
