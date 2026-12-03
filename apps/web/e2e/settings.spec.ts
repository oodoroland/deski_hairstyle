import { expect, test } from "@playwright/test";
import { signIn } from "./owner";

/**
 * Phase 6a owner journey: business details, the trust strip and the watermark,
 * each saved on its own. Settings are shared by every run, so values are
 * written fresh each time and only what this test set is checked.
 */
test("owner edits business details, the trust strip and the watermark", async ({ page }) => {
    await signIn(page, { next: "/dashboard/settings" });
    await expect(page).toHaveURL("/dashboard/settings");

    const business = page.getByRole("region", { name: "Business" });
    await business.getByLabel("WhatsApp number").fill("0803 999 0000");
    await business.getByLabel("Instagram (optional)").fill("instagram.com/deski.hair");
    await expect(business).toContainText("You have unsaved changes.");
    await business.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByRole("region", { name: "Notifications" })).toContainText(
        "Business details saved",
    );
    // Shown back the way the shop stored it.
    await expect(business.getByLabel("WhatsApp number")).toHaveValue("+234 803 999 0000");
    await expect(business.getByLabel("Instagram (optional)")).toHaveValue("@deski.hair");

    // An edit in one card survives a save in another.
    const trust = page.getByRole("region", { name: "Trust strip" });
    const watermark = page.getByRole("region", { name: "Watermark" });
    const run = Date.now().toString(36);
    await trust.getByLabel("Detail").first().fill(`Same day ${run}`);
    // Settings persist between runs: pick a position other than the saved one.
    const position = (await watermark.getByRole("radio", { name: "Centre" }).isChecked())
        ? "Top left"
        : "Centre";
    await watermark.getByText(position, { exact: true }).click();
    await watermark.getByRole("button", { name: "Save changes" }).click();
    await expect(watermark).toContainText("All changes saved.");
    await expect(trust.getByLabel("Detail").first()).toHaveValue(`Same day ${run}`);
    await expect(trust.getByRole("list", { name: "Trust strip preview" })).toContainText(
        `Same day ${run}`,
    );
    await trust.getByRole("button", { name: "Save changes" }).click();
    await expect(trust).toContainText("All changes saved.");

    await page.reload();
    await expect(
        page.getByRole("region", { name: "Trust strip" }).getByLabel("Detail").first(),
    ).toHaveValue(`Same day ${run}`);
    await expect(page.getByRole("radio", { name: position })).toBeChecked();
});
