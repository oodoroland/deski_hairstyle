import { expect, test } from "@playwright/test";
import { productWithStock, recordOrder } from "./order-helpers";
import { signIn } from "./owner";

/**
 * Phase 4 owner journey: take a cash deposit, record a transfer, confirm it once
 * the money arrives, and see the overview follow along.
 */
test("owner records part payments and confirms a transfer", async ({ page }) => {
    const productName = `Payments ${Date.now().toString(36)}`;
    await signIn(page, { next: "/dashboard/products/new" });
    await expect(page).toHaveURL("/dashboard/products/new");
    await productWithStock(page, productName, "5");
    await recordOrder(page, productName, 1); // ₦10,000 + ₦2,000 delivery

    const payments = page.getByRole("region", { name: "Payments" });
    await expect(payments).toContainText("Unpaid");
    await expect(payments).toContainText("Still to pay ₦12,000");

    // A cash deposit counts at once.
    await payments.getByRole("button", { name: "Record payment" }).click();
    await payments.getByText("Cash", { exact: true }).click();
    await payments.getByLabel("Amount (₦)").fill("5,000");
    await payments.getByLabel("Note (optional)").fill("Deposit");
    await payments.getByRole("button", { name: "Save payment" }).click();
    await expect(payments).toContainText("Part-paid");
    await expect(payments).toContainText("Still to pay ₦7,000");

    // The rest by transfer: waiting until the money shows in the account.
    await payments.getByRole("button", { name: "Record payment" }).click();
    await expect(payments.getByLabel("Amount (₦)")).toHaveValue("7000");
    await payments.getByRole("button", { name: "Save payment" }).click();
    await expect(payments).toContainText("Waiting to confirm");
    await expect(payments.getByRole("button", { name: "Record payment" })).toBeHidden();

    await page.goto("/dashboard");
    await expect(page.getByText("Transfers to confirm")).toBeVisible();
    await page
        .getByRole("link", { name: new RegExp(productName.replace("Payments", "Ada Payments")) })
        .click();

    await payments.getByRole("button", { name: "Money received" }).click();
    await expect(payments).toContainText("Fully paid");
    await expect(payments.getByText("Paid", { exact: true }).first()).toBeVisible();

    // Fully paid: completing needs no warning.
    await page.getByRole("button", { name: "Complete Order" }).first().click();
    await expect(page.getByRole("region", { name: "Order summary" })).toContainText("Completed");

    await page.goto("/dashboard/orders");
    await page.getByLabel("Payment", { exact: true }).selectOption("PARTIALLY_PAID");
    await expect(page.getByRole("table")).not.toContainText(`Ada ${productName}`);
});
