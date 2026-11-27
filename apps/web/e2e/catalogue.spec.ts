import { expect, test } from "@playwright/test";
import { signIn } from "./owner";

/**
 * Phase 1 owner journey: category → product with a default variant → second
 * variant → switch default → list shows the price range.
 * Names carry a run id because the end-to-end database is not reset between runs.
 */
test("owner builds a product with two lengths", async ({ page }) => {
    const run = Date.now().toString(36);
    const categoryName = `Wigs ${run}`;
    const productName = `Bone Straight ${run}`;

    await signIn(page, { next: "/dashboard/categories" });
    await expect(page).toHaveURL("/dashboard/categories");

    await page.getByLabel("New category").fill(categoryName);
    await page.getByRole("button", { name: "Add category" }).click();
    await expect(page.getByRole("cell", { name: categoryName, exact: true })).toBeVisible();

    await page.getByRole("link", { name: "Products" }).click();
    await page.getByRole("link", { name: "New product" }).click();
    await page.getByLabel("Name").fill(productName);
    await page.getByLabel("Category").selectOption({ label: categoryName });
    await page.getByLabel("Price (₦)").fill("25,000");
    await page.getByLabel("Old price (₦, optional)").fill("30,000");
    await page.getByRole("button", { name: "Add option" }).click();
    await page.getByLabel("Option 1 name").fill("Length");
    await page.getByLabel("Option 1 value").fill("16 inch");
    await page.getByRole("button", { name: "Save product" }).click();

    await expect(page.getByRole("heading", { name: productName })).toBeVisible();
    const variants = page.getByRole("table");
    const shorter = variants.getByRole("row", { name: /Length: 16 inch/ });
    await expect(shorter).toContainText(/[A-Z]{1,3}-\d{4}/); // generated SKU
    await expect(shorter).toContainText("₦25,000");
    await expect(shorter.locator("s")).toHaveText("Old price ₦30,000");
    await expect(shorter).toContainText("Default");

    await page.getByRole("button", { name: "Add variant" }).click();
    await page.getByLabel("Price (₦)").fill("32000");
    await page.getByRole("button", { name: "Add option" }).click();
    await page.getByLabel("Option 1 name").fill("Length");
    await page.getByLabel("Option 1 value").fill("20 inch");
    await page.getByRole("button", { name: "Add variant" }).last().click();

    const longer = variants.getByRole("row", { name: /Length: 20 inch/ });
    await expect(longer).toContainText("₦32,000");
    await longer.getByRole("button", { name: "Make default" }).click();
    await expect(longer).toContainText("Default");
    await expect(variants.getByRole("row", { name: /Length: 16 inch/ })).not.toContainText(
        "Default",
    );

    await page.getByRole("link", { name: "All products" }).click();
    const listed = page.getByRole("row", { name: new RegExp(productName) });
    await expect(listed).toContainText("₦25,000 – ₦32,000");
    await expect(listed).toContainText(categoryName);
});

test("a duplicate product name is explained, not lost", async ({ page }) => {
    const productName = `Pixie ${Date.now().toString(36)}`;
    await signIn(page, { next: "/dashboard/products/new" });
    await expect(page).toHaveURL("/dashboard/products/new");

    for (let attempt = 0; attempt < 2; attempt++) {
        await page.goto("/dashboard/products/new");
        await page.getByLabel("Name").fill(productName);
        await page.getByLabel("Price (₦)").fill("1000");
        await page.getByRole("button", { name: "Save product" }).click();
        if (attempt === 0)
            await expect(page.getByRole("heading", { name: productName })).toBeVisible();
    }

    await expect(page.locator("form [role=alert]")).toContainText("already exists");
    await expect(page.getByLabel("Name")).toHaveValue(productName);
});
