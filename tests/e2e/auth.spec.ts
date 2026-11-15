import { expect, test } from "@playwright/test";
import en from "../../messages/en.json";
import { ACCOUNTS, fillLogin, signIn } from "./helpers";

test.describe("auth", () => {
  test("guests are sent to the login page from the buyer portal", async ({ page }) => {
    await page.goto("/account/orders");
    await expect(page).toHaveURL(/\/login\?callbackUrl=%2Faccount%2Forders/);
  });

  test("a wrong password shows an error and does not sign in", async ({ page }) => {
    await fillLogin(page, ACCOUNTS.buyer.email, "definitely-not-the-password");
    // Filter by text: Next's route announcer is also role="alert".
    await expect(page.getByRole("alert").filter({ hasText: en.Auth.login.errors.invalid_credentials })).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test("a buyer signs in to the Farsi portal and cannot open admin", async ({ page }) => {
    await signIn(page, "buyer");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/account(\/|$)/);
  });

  test("security headers are set", async ({ request }) => {
    const h = (await request.get("/")).headers();
    expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(h["x-frame-options"]).toBe("DENY");
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(h["x-powered-by"]).toBeUndefined();
  });
});
