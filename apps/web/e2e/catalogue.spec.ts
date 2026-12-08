import { expect, test } from "@playwright/test";
import { openStep, signIn } from "./owner";

/**
 * Phase 1 owner journey: a category, a product with a default variant, a second
 * variant, switching the default, then the list showing the price range.
 * Names carry a run id because the end-to-end database is not reset between runs.
 */
test("owner builds a product with two lengths", async ({ page }) => {
    const run = Date.now().toString(36);
    // Typed in title case: the API saves category names that way.
    const categoryName = `Wigs ${run.toUpperCase()}`;
    const productName = `Bone Straight ${run}`;

    await signIn(page, { next: "/dashboard/categories" });
    await expect(page).toHaveURL("/dashboard/categories");

    await page.getByLabel("New category").fill(categoryName);
    await page.getByRole("button", { name: "Add category" }).click();
    await expect(
        page.getByRole("list", { name: "Categories" }).getByText(categoryName, { exact: true }),
    ).toBeVisible();

    await page.getByRole("link", { name: "Products", exact: true }).click();
    await page.getByRole("link", { name: "Add Product" }).click();
    await page.getByLabel("Product name").fill(productName);
    await page.getByLabel("Category").selectOption({ label: categoryName });
    await page.getByLabel("Key features").fill("100% Human Hair");
    await page.getByLabel("Key features").press("Enter");
    // Next walks through the steps in order.
    await page.getByRole("button", { name: "Next: Media" }).click();
    await page.getByRole("button", { name: "Next: Versions" }).click();
    await page.getByRole("radio", { name: /Different versions/ }).check();
    await page.getByRole("button", { name: "Length", exact: true }).click();
    await page.getByRole("group", { name: "Length" }).getByRole("button", { name: '16"' }).click();
    await page.getByRole("button", { name: "Next: Price & Stock" }).click();
    // One combination: a single price and stock, like a product with one version.
    await page.getByLabel("Price (₦)", { exact: true }).fill("25,000");
    await page.getByLabel("Compare at price (₦)").fill("30,000");
    await page.getByLabel("Cost price (₦)").fill("17,500");
    await page.getByRole("button", { name: "Publish Product" }).click();

    await expect(page.getByRole("heading", { name: productName })).toBeVisible();
    // The confirmation outlives the move to the product page.
    await expect(page.getByRole("region", { name: "Notifications" })).toContainText(
        "Product published",
    );
    await expect(page.getByRole("button", { name: "Remove 100% Human Hair" })).toBeVisible();
    await openStep(page, "Variants");
    await expect(page).toHaveURL(/step=variants/);
    const shorter = page.getByRole("article", { name: /Length: 16"/ });
    await expect(shorter).toContainText(/[A-Z]{1,3}-\d{4}/); // generated SKU
    await expect(shorter).toContainText("₦25,000");
    await expect(shorter.locator("s")).toHaveText("Old price ₦30,000");
    await expect(shorter).toContainText("Default");

    await page.getByRole("button", { name: "Add variant" }).click();
    await page.getByLabel("Length", { exact: true }).selectOption("New value…");
    await page.getByLabel("New Length").fill("20 inch");
    await page.getByLabel("Price (₦)", { exact: true }).fill("32000");
    await page.getByRole("button", { name: "Add variant" }).last().click();

    const longer = page.getByRole("article", { name: /Length: 20 inch/ });
    await expect(longer).toContainText("₦32,000");
    await longer.getByRole("button", { name: /^Edit/ }).click();
    await page.getByRole("checkbox", { name: /Default/ }).check();
    await page.getByRole("button", { name: "Save variant" }).click();
    await expect(longer).toContainText("Default");
    await expect(page.getByRole("region", { name: "Notifications" })).toContainText(
        "Default variant changed",
    );
    await expect(page.getByRole("article", { name: /Length: 16"/ })).not.toContainText("Default");

    await page.getByRole("link", { name: "All products" }).click();
    const listed = page.getByRole("row", { name: new RegExp(productName) });
    // The list shows the default variant (now the 20 inch) and the variant count.
    await expect(listed).toContainText("₦32,000");
    await expect(listed).toContainText("2 variants");
    await expect(listed).toContainText(categoryName);
});

test("owner adds several lengths and textures in one go", async ({ page }) => {
    const productName = `Body Wave ${Date.now().toString(36)}`;
    await signIn(page, { next: "/dashboard/products/new" });
    await expect(page).toHaveURL("/dashboard/products/new");

    await page.getByLabel("Product name").fill(productName);
    await openStep(page, "Versions");
    await page.getByRole("radio", { name: /Different versions/ }).check();
    await page.getByRole("button", { name: "Length", exact: true }).click();
    const length = page.getByRole("group", { name: "Length" });
    await length.getByRole("button", { name: '18"' }).click();
    await length.getByRole("button", { name: '22"' }).click();
    await page.getByRole("button", { name: "Texture", exact: true }).click();
    const texture = page.getByRole("group", { name: "Texture" });
    await texture.getByRole("button", { name: "Straight" }).click();
    await texture.getByRole("button", { name: "Body Wave" }).click();
    await openStep(page, "Price & Stock");
    await page.getByLabel("Price (₦)", { exact: true }).fill("40,000");
    await expect(page.getByRole("heading", { name: "Versions (4)" })).toBeVisible();

    await page.getByRole("button", { name: 'Remove 18" · Body Wave' }).click();
    await page.getByLabel('Price (₦) for 22" · Straight', { exact: true }).fill("55,000");
    await page.getByLabel('Stock for 22" · Body Wave', { exact: true }).fill("3");
    await page.getByRole("radio", { name: 'Make 22" · Straight the default' }).check();
    await page.getByRole("button", { name: "Publish Product" }).click();

    await expect(page.getByRole("heading", { name: productName })).toBeVisible();
    await openStep(page, "Variants");
    await expect(page.getByRole("article")).toHaveCount(3);
    const longStraight = page.getByRole("article", { name: /Length: 22" · Texture: Straight/ });
    await expect(longStraight).toContainText("₦55,000");
    await expect(longStraight).toContainText("Default");
    const longWavy = page.getByRole("article", { name: /Length: 22" · Texture: Body Wave/ });
    await expect(longWavy).toContainText("₦40,000");
    await expect(longWavy).toContainText("3 in stock");
});

test("a duplicate product name is explained, not lost", async ({ page }) => {
    const productName = `Pixie ${Date.now().toString(36)}`;
    await signIn(page, { next: "/dashboard/products/new" });
    await expect(page).toHaveURL("/dashboard/products/new");

    for (let attempt = 0; attempt < 2; attempt++) {
        await page.goto("/dashboard/products/new");
        await page.getByLabel("Product name").fill(productName);
        await openStep(page, "Price & Stock");
        await page.getByLabel("Price (₦)", { exact: true }).fill("1000");
        await page.getByRole("button", { name: "Publish Product" }).click();
        if (attempt === 0)
            await expect(page.getByRole("heading", { name: productName })).toBeVisible();
    }

    await expect(page.locator("form [role=alert]")).toContainText("already exists");
    await expect(page.getByLabel("Product name")).toHaveValue(productName);
});

test("product filters narrow the list and survive a reload", async ({ page }) => {
    const run = Date.now().toString(36);
    await signIn(page, { next: "/dashboard/products/new" });
    await expect(page).toHaveURL("/dashboard/products/new");
    for (const [name, stock] of [
        [`Plenty ${run}`, "20"],
        [`Scarce ${run}`, "2"],
    ] as const) {
        await page.goto("/dashboard/products/new");
        await page.getByLabel("Product name").fill(name);
        await openStep(page, "Price & Stock");
        await page.getByLabel("Price (₦)", { exact: true }).fill("5000");
        await page.getByLabel("Stock quantity").fill(stock);
        await page.getByRole("button", { name: "Publish Product" }).click();
        await expect(page.getByRole("heading", { name })).toBeVisible();
    }

    await page.goto("/dashboard/products");
    await page.getByRole("searchbox").fill(run);
    await expect(page.getByRole("row", { name: new RegExp(`Plenty ${run}`) })).toBeVisible();
    await page.getByLabel("Stock status").selectOption("low");

    const rows = page.getByRole("row", { name: new RegExp(run) });
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText(`Scarce ${run}`);
    await expect(rows.first()).toContainText("Low Stock");
    await expect(page).toHaveURL(new RegExp(`q=${run}.*status=low`));

    await page.reload();
    await expect(page.getByRole("searchbox")).toHaveValue(run);
    await expect(page.getByRole("row", { name: new RegExp(run) })).toHaveCount(1);
});

test("a draft keeps its formatted description and shows as Draft in the list", async ({ page }) => {
    const productName = `Draft Bob ${Date.now().toString(36)}`;
    await signIn(page, { next: "/dashboard/products/new" });
    await expect(page).toHaveURL("/dashboard/products/new");

    await page.getByLabel("Product Name").fill(productName);
    const description = page.getByRole("textbox", { name: "Product Description" });
    await description.click();
    await page.getByRole("button", { name: "Bold" }).click();
    await page.keyboard.type("Silky");
    await page.getByRole("button", { name: "Bold" }).click();
    await page.keyboard.type(" and soft.");
    await openStep(page, "Price & Stock");
    await page.getByLabel("Price (₦)", { exact: true }).fill("9000");
    await page.getByRole("radio", { name: "Save as draft" }).check();
    await page.getByRole("button", { name: "Save Draft" }).click();

    await expect(page.getByRole("heading", { name: productName })).toBeVisible();
    await expect(page.getByRole("region", { name: "Notifications" })).toContainText("Draft saved");
    const saved = page.getByRole("textbox", { name: "Description" });
    await expect(saved.locator("strong")).toHaveText("Silky");
    await expect(saved).toContainText("Silky and soft.");
    await expect(page.getByRole("radio", { name: "Draft" })).toBeChecked();

    await page.getByRole("link", { name: "All products" }).click();
    await expect(page.getByRole("row", { name: new RegExp(productName) })).toContainText("Draft");
});

test("the step survives a refresh, and a missing name sends the owner back to Details", async ({
    page,
}) => {
    await signIn(page, { next: "/dashboard/products/new" });
    await expect(page).toHaveURL("/dashboard/products/new");
    await openStep(page, "Price & Stock");
    await page.getByLabel("Price (₦)", { exact: true }).fill("5000");

    await openStep(page, "Versions");
    await expect(page).toHaveURL("/dashboard/products/new?step=versions");
    // Only the current step is on screen.
    await expect(page.getByLabel("Price (₦)", { exact: true })).toBeHidden();
    await expect(page.getByRole("heading", { name: "Product Images" })).toBeHidden();
    await page.reload();
    await expect(page.getByRole("radio", { name: /One version/ })).toBeChecked();

    // The price typed before the reload is gone (nothing was saved), so both are missing.
    await page.getByRole("button", { name: "Publish Product" }).click();
    await expect(page).toHaveURL("/dashboard/products/new");
    await expect(page.getByText("Name is required.")).toBeVisible();
    const steps = page.getByRole("navigation", { name: "Steps" });
    await expect(steps.getByRole("button", { name: /Price & Stock.*has errors/ })).toBeVisible();
});
