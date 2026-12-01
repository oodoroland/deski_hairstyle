import { expect, test } from "@playwright/test";
import { openStep, signIn } from "./owner";

/**
 * Phase 2 owner journey: opening stock, restock, a refused over-removal, an
 * adjustment with a reason, the low-stock filter, then history.
 * Names carry a run id because the end-to-end database is not reset between runs.
 */
test("owner restocks, corrects and reviews stock", async ({ page }) => {
    const productName = `Kinky Curl ${Date.now().toString(36)}`;

    await signIn(page, { next: "/dashboard/products/new" });
    await expect(page).toHaveURL("/dashboard/products/new");
    await page.getByLabel("Product name").fill(productName);
    await openStep(page, "Price & Stock");
    await page.getByLabel("Price (₦)", { exact: true }).fill("18000");
    await page.getByLabel("Stock quantity").fill("5");
    await page.getByRole("button", { name: "Publish Product" }).click();
    await expect(page.getByRole("heading", { name: productName })).toBeVisible();

    await page.getByRole("link", { name: "Stock" }).click();
    // Applied as you type, after a short pause.
    await page.getByRole("searchbox", { name: "Search products or SKU" }).fill(productName);
    const row = page.getByRole("row", { name: new RegExp(productName) });
    await expect(row.getByRole("cell").nth(2)).toHaveText("5");

    await row.getByRole("button", { name: /^Restock/ }).click();
    await page.getByLabel("Quantity received").fill("10");
    await page.getByLabel("Note (optional)").fill("Delivery");
    await page.getByRole("button", { name: "Add stock" }).click();
    await expect(row.getByRole("cell").nth(2)).toHaveText("15");
    const toasts = page.getByRole("region", { name: "Notifications" });
    await expect(toasts).toContainText("Stock added");
    await expect(toasts).toContainText("15 on hand now.");

    await row.getByRole("button", { name: /^Adjust/ }).click();
    await page.getByLabel("Quantity", { exact: true }).fill("20");
    await page.getByLabel("Reason").fill("Recount");
    await page.getByRole("button", { name: "Save adjustment" }).click();
    await expect(page.locator("form [role=alert]")).toHaveText("Not enough stock: 15 on hand.");

    await page.getByLabel("Quantity", { exact: true }).fill("14");
    await page.getByLabel("Reason").fill("Damaged in rain");
    await page.getByRole("button", { name: "Save adjustment" }).click();
    await expect(toasts).toContainText("Stock adjusted");
    await expect(row.getByRole("cell").nth(2)).toHaveText("1Low");

    await page.getByRole("checkbox", { name: /Low stock only/ }).check();
    await expect(row).toBeVisible();

    await row.getByRole("button", { name: /^History of/ }).click();
    // Scoped: toasts are list items too.
    const history = page.getByRole("list", { name: "Stock history" }).getByRole("listitem");
    await expect(history).toHaveCount(3);
    await expect(history.nth(0)).toContainText("-14");
    await expect(history.nth(0)).toContainText("Damaged in rain");
    await expect(history.nth(2)).toContainText("Opening stock");
});
