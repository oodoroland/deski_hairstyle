import { expect, test, type Page } from "@playwright/test";
import { openStep, signIn } from "./owner";

/**
 * Phase 3 owner journey: record an order (stock is held), complete it (stock
 * leaves the shelf), cancel another (stock comes back), and find the customer.
 * Names carry a run id because the end-to-end database is not reset between runs.
 */
async function productWithStock(page: Page, name: string, stock: string) {
    await page.goto("/dashboard/products/new");
    await page.getByLabel("Product name").fill(name);
    await openStep(page, "Price & Stock");
    await page.getByLabel("Price (₦)", { exact: true }).fill("10,000");
    await page.getByLabel("Stock quantity").fill(stock);
    await page.getByRole("button", { name: "Publish Product" }).click();
    await expect(page.getByRole("heading", { name })).toBeVisible();
}

async function recordOrder(page: Page, productName: string, quantity: number) {
    await page.goto("/dashboard/orders");
    await page.getByRole("link", { name: "New order" }).click();
    await page.getByLabel("Phone number").fill("0803 555 0101");
    await page.getByLabel("Customer name").fill(`Ada ${productName}`);
    await page.getByRole("searchbox", { name: "Find an item to add" }).fill(productName);
    await page.getByRole("button", { name: `Add ${productName} (Standard)` }).click();
    for (let n = 1; n < quantity; n++) {
        await page.getByRole("button", { name: "One more" }).click();
    }
    // The chips are labels around visually hidden radios: tap the visible chip, as a person would.
    await page.getByText("WhatsApp", { exact: true }).click();
    await page.getByText("Delivery", { exact: true }).click();
    await page.getByLabel("Delivery address").fill("12 Admiralty Way, Lekki");
    await page.getByLabel("Delivery fee (₦)").fill("2,000");
    await page.getByRole("button", { name: "Record order" }).first().click();
    await expect(page.getByRole("heading", { name: "Order Details", exact: true })).toBeVisible();
}

async function stockRow(page: Page, productName: string) {
    await page.goto("/dashboard/stock");
    await page.getByRole("searchbox", { name: "Search products or SKU" }).fill(productName);
    return page.getByRole("row", { name: new RegExp(productName) });
}

test("owner records, completes and cancels orders", async ({ page }) => {
    const productName = `Orders ${Date.now().toString(36)}`;
    await signIn(page, { next: "/dashboard/products/new" });
    await expect(page).toHaveURL("/dashboard/products/new");
    await productWithStock(page, productName, "5");

    await recordOrder(page, productName, 2);
    await expect(page.getByRole("region", { name: "Notifications" })).toContainText("recorded");
    const summary = page.getByRole("region", { name: "Order summary" });
    await expect(summary).toContainText(/DH-\d{4}/);
    await expect(summary).toContainText("Pending");
    await expect(page.getByText("₦22,000").last()).toBeVisible();
    const orderUrl = page.url();

    // Held, not yet sold: still 5 on the shelf, 2 of them held.
    const held = await stockRow(page, productName);
    await expect(held).toContainText("5");
    await expect(held).toContainText("2 held for orders");

    await page.goto(orderUrl);
    await page.getByRole("button", { name: "Complete Order" }).click();
    await expect(summary).toContainText("Completed");
    await expect(page.getByRole("button", { name: "Complete Order" })).toBeHidden();
    const sold = await stockRow(page, productName);
    await expect(sold.getByRole("cell").nth(2)).toHaveText(/^3/); // 3 on hand (and "Low")

    // A cancelled order gives its held stock back.
    await recordOrder(page, productName, 3);
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: "Cancel Order" }).click();
    await expect(summary).toContainText("Cancelled");
    const released = await stockRow(page, productName);
    await expect(released).not.toContainText("held for orders");

    // The cancelled order is not counted as an order taken, and nothing was spent on it.
    await page.getByRole("link", { name: "Customers" }).click();
    await page.getByRole("searchbox", { name: "Search customers" }).fill(`Ada ${productName}`);
    const customer = page.getByRole("row", { name: new RegExp(`Ada ${productName}`) });
    await expect(customer).toContainText("+234 803 555 0101");
    await expect(customer).toContainText("1 cancelled");
    await expect(customer).toContainText("₦22,000");

    await customer.getByRole("link", { name: /^View/ }).click();
    await expect(page.getByRole("heading", { name: "Orders" })).toBeVisible();
    await expect(page.getByRole("table")).toContainText("Cancelled");
    await page.getByRole("button", { name: "Edit" }).click();
    await page.getByLabel("Name").fill(`Ada Obi ${productName}`);
    await page.getByRole("button", { name: "Save details" }).click();
    await expect(page.getByRole("region", { name: "Notifications" })).toContainText(
        "Customer saved",
    );
    await expect(page.getByText(`Ada Obi ${productName}`).first()).toBeVisible();
});
