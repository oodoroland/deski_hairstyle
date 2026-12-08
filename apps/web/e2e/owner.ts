import type { Page } from "@playwright/test";

/**
 * The e2e run's own owner, created by prepare-database.ts in the throwaway
 * e2e database: not a real account, so the defaults are fine to commit.
 */
export const owner = {
    email: process.env.E2E_OWNER_EMAIL ?? "owner@deski.test",
    password: process.env.E2E_OWNER_PASSWORD ?? "e2e-only-owner-password",
};

export const API_URL = `http://localhost:${process.env.E2E_API_PORT ?? "4100"}`;
export const SESSION_COOKIE = /^(__Host-)?deski_session$/;

export async function fillLogin(page: Page, credentials: { email: string; password: string }) {
    await page.getByLabel("Email Address").fill(credentials.email);
    await page.getByLabel("Password", { exact: true }).fill(credentials.password);
}

export async function signIn(page: Page, options: { rememberMe?: boolean; next?: string } = {}) {
    await page.goto(options.next ? `/login?next=${encodeURIComponent(options.next)}` : "/login");
    await fillLogin(page, owner);
    if (options.rememberMe) {
        await page.getByRole("checkbox", { name: "Remember me" }).check();
    }
    await page.getByRole("button", { name: "Sign In" }).click();
}

/** Opens a step of the add/edit product form from the step bar (steps never lock). */
export async function openStep(page: Page, label: string) {
    await page
        .getByRole("navigation", { name: "Steps" })
        .getByRole("button", { name: label, exact: true })
        .click();
}
