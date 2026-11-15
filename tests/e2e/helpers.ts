import { expect, type Page } from "@playwright/test";
import en from "../../messages/en.json";

/** Seed accounts (prisma/seed.ts). Passwords come from .env.local or CI env. */
export const ACCOUNTS = {
  buyer: { email: process.env.E2E_BUYER_EMAIL ?? "buyer@vortex.test", password: process.env.E2E_BUYER_PASSWORD ?? process.env.SEED_CUSTOMER_PASSWORD },
  admin: { email: process.env.E2E_ADMIN_EMAIL ?? "admin@vortex.test", password: process.env.E2E_ADMIN_PASSWORD ?? process.env.SEED_ADMIN_PASSWORD },
};

export async function fillLogin(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel(en.Auth.fields.email).fill(email);
  await page.getByLabel(en.Auth.fields.password).fill(password);
  await page.getByRole("button", { name: en.Auth.login.submit }).click();
}

/** Signs in through the public login page; staff land on /admin, buyers on /account. */
export async function signIn(page: Page, who: keyof typeof ACCOUNTS) {
  const { email, password } = ACCOUNTS[who];
  if (!password) throw new Error(`No password for the ${who} test account: set SEED_* in .env.local or E2E_*_PASSWORD.`);
  await fillLogin(page, email, password);
  await expect(page).toHaveURL(who === "admin" ? /\/admin(\/|$)/ : /\/account(\/|$)/);
}
