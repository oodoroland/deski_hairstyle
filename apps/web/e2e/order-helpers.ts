import { expect, type Page } from "@playwright/test";
import { openStep } from "./owner";

/** A published single-version product at ₦10,000 with this much stock. */
export async function productWithStock(page: Page, name: string, stock: string) {
    await page.goto("/dashboard/products/new");
    await page.getByLabel("Product name").fill(name);
    await openStep(page, "Price & Stock");
    await page.getByLabel("Price (₦)", { exact: true }).fill("10,000");
    await page.getByLabel("Stock quantity").fill(stock);
    await page.getByRole("button", { name: "Publish Product" }).click();
    await expect(page.getByRole("heading", { name })).toBeVisible();
}

/** A phone number of its own per test run, so specs running side by side never share a customer. */
export function uniquePhone(): { typed: string; shown: string } {
    const digits = String(Date.now()).slice(-7);
    return {
        typed: `0803 ${digits.slice(0, 3)} ${digits.slice(3)}`,
        shown: `+234 803 ${digits.slice(0, 3)} ${digits.slice(3)}`,
    };
}

export async function recordOrder(
    page: Page,
    productName: string,
    quantity: number,
    phone = uniquePhone().typed,
) {
    await page.goto("/dashboard/orders");
    await page.getByRole("link", { name: "New order" }).click();
    await page.getByLabel("Phone number").fill(phone);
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

export async function stockRow(page: Page, productName: string) {
    await page.goto("/dashboard/stock");
    await page.getByRole("searchbox", { name: "Search products or SKU" }).fill(productName);
    return page.getByRole("row", { name: new RegExp(productName) });
}
