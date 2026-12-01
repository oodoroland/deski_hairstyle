import { expect, test } from "@playwright/test";
import { API_URL, SESSION_COOKIE, fillLogin, owner, signIn } from "./owner";

async function sessionCookie(page: import("@playwright/test").Page) {
    const cookies = await page.context().cookies(API_URL);
    return cookies.find((cookie) => SESSION_COOKIE.test(cookie.name));
}

test.describe("admin sign-in", () => {
    test("dashboard redirects anonymous visitors to login with a return path", async ({ page }) => {
        await page.goto("/dashboard");
        await expect(page).toHaveURL("/login?next=%2Fdashboard");
        await expect(page.getByRole("heading", { name: "Welcome Back" })).toBeVisible();
    });

    test("wrong password shows a generic error and clears the password", async ({ page }) => {
        await page.goto("/login");
        await fillLogin(page, { email: owner.email, password: "definitely-not-the-password" });
        await page.getByRole("button", { name: "Sign In" }).click();

        await expect(page.locator("form [role=alert]")).toHaveText("Invalid email or password.");
        await expect(page.getByLabel("Password", { exact: true })).toHaveValue("");
        await expect(page.getByLabel("Email Address")).toHaveValue(owner.email);
    });

    test("sign-in without 'remember me' sets an HttpOnly browser-session cookie", async ({
        page,
    }) => {
        await signIn(page);
        await expect(page).toHaveURL("/dashboard");
        await expect(page.getByText(owner.email.toLowerCase())).toBeVisible();

        const cookie = await sessionCookie(page);
        expect(cookie?.httpOnly).toBe(true);
        expect(cookie?.expires).toBe(-1); // no Expires attribute
    });

    test("'remember me' sets a persistent cookie of about seven days", async ({ page }) => {
        await signIn(page, { rememberMe: true });
        await expect(page).toHaveURL("/dashboard");

        const cookie = await sessionCookie(page);
        const days = ((cookie?.expires ?? 0) * 1000 - Date.now()) / 86_400_000;
        expect(days).toBeGreaterThan(6.9);
        expect(days).toBeLessThanOrEqual(7);
    });

    test("returns to the requested page after sign-in", async ({ page }) => {
        await signIn(page, { next: "/dashboard?tab=orders" });
        await expect(page).toHaveURL("/dashboard?tab=orders");
    });

    test("ignores off-site return paths", async ({ page }) => {
        await signIn(page, { next: "//evil.example" });
        await expect(page).toHaveURL("/dashboard");
    });

    test("a signed-in visitor is sent past the login page", async ({ page }) => {
        await signIn(page, { rememberMe: true });
        await expect(page).toHaveURL("/dashboard");
        await page.goto("/login?next=%2Fdashboard%3Ftab%3Dorders");
        await expect(page).toHaveURL("/dashboard?tab=orders");
    });

    test("sign-out revokes the session on the server", async ({ page, request }) => {
        await signIn(page);
        await expect(page).toHaveURL("/dashboard");
        const cookie = await sessionCookie(page);
        expect(cookie).toBeDefined();

        await page.getByRole("button", { name: "Sign out" }).click();
        await expect(page).toHaveURL("/login");

        // Replaying the old cookie must fail: logout is not just a client-side redirect.
        const replay = await request.get(`${API_URL}/auth/me`, {
            headers: { Cookie: `${cookie?.name}=${cookie?.value}` },
        });
        expect(replay.status()).toBe(401);
    });
});

test.describe("login layout", () => {
    for (const viewport of [
        { width: 1280, height: 720 },
        { width: 1920, height: 1080 },
        { width: 390, height: 844 },
    ]) {
        test(`fits ${viewport.width}x${viewport.height} without scrolling`, async ({ page }) => {
            await page.setViewportSize(viewport);
            await page.goto("/login");
            const overflow = await page.evaluate(() => ({
                vertical: document.documentElement.scrollHeight > window.innerHeight,
                horizontal: document.documentElement.scrollWidth > window.innerWidth,
            }));
            expect(overflow).toEqual({ vertical: false, horizontal: false });
        });
    }
});

test("a session that ends mid-visit returns to sign-in, then back to the same view", async ({
    page,
}) => {
    await signIn(page, { next: "/dashboard/products?status=low" });
    await expect(page).toHaveURL("/dashboard/products?status=low");
    await expect(page.getByRole("table")).toBeVisible();

    // End the session on the server, as an expiry or a sign-out elsewhere would.
    const origin = new URL(page.url()).origin;
    const logout = await page.request.post(`${API_URL}/auth/logout`, {
        headers: { Origin: origin },
    });
    expect(logout.status()).toBe(204);

    // The next data request gets a 401; the query client sends the user to sign in.
    await page.getByRole("link", { name: "Stock" }).click();
    await expect(page).toHaveURL("/login?next=%2Fdashboard%2Fstock");

    await fillLogin(page, owner);
    await page.getByRole("button", { name: "Sign In" }).click();
    await expect(page).toHaveURL("/dashboard/stock");
});
