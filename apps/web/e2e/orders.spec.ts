import { expect, test } from "@playwright/test";
import { productWithStock, recordOrder, stockRow, uniquePhone } from "./order-helpers";
import { signIn } from "./owner";

/**
 * Phase 3 owner journey: record an order (stock is held), complete it (stock
 * leaves the shelf), cancel another (stock comes back), and find the customer.
 * Names carry a run id because the end-to-end database is not reset between runs.
 */
test("owner records, completes and cancels orders", async ({ page }) => {
    const productName = `Orders ${Date.now().toString(36)}`;
    const phone = uniquePhone();
    await signIn(page, { next: "/dashboard/products/new" });
    await expect(page).toHaveURL("/dashboard/products/new");
    await productWithStock(page, productName, "5");

    await recordOrder(page, productName, 2, phone.typed);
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

    // Unpaid: completing asks first (pay on delivery is allowed, but never by accident).
    await page.goto(orderUrl);
    await page.getByRole("button", { name: "Complete Order" }).click();
    const warning = page.getByRole("dialog", { name: /^Complete order DH-\d{4}\?$/ });
    await expect(warning).toContainText("still has ₦22,000 to pay");
    await warning.getByRole("button", { name: "Complete anyway" }).click();
    await expect(summary).toContainText("Completed");
    await expect(page.getByRole("button", { name: "Complete Order" })).toBeHidden();
    const sold = await stockRow(page, productName);
    await expect(sold.getByRole("cell").nth(2)).toHaveText(/^3/); // 3 on hand (and "Low")

    // A cancelled order gives its held stock back.
    await recordOrder(page, productName, 3, phone.typed);
    await page.getByRole("button", { name: "Cancel Order" }).click();
    const cancelDialog = page.getByRole("dialog", { name: /^Cancel order DH-\d{4}\?$/ });
    await expect(cancelDialog).toContainText("Its items go back on sale.");
    await cancelDialog.getByRole("button", { name: "Cancel order", exact: true }).click();
    await expect(summary).toContainText("Cancelled");
    const released = await stockRow(page, productName);
    await expect(released).not.toContainText("held for orders");

    // The cancelled order is not counted as an order taken, and nothing was spent on it.
    await page.getByRole("link", { name: "Customers" }).click();
    await page.getByRole("searchbox", { name: "Search customers" }).fill(`Ada ${productName}`);
    const customer = page.getByRole("row", { name: new RegExp(`Ada ${productName}`) });
    await expect(customer).toContainText(phone.shown);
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
