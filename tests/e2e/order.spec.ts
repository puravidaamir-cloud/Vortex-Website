import { expect, test } from "@playwright/test";
import en from "../../messages/en.json";
import fa from "../../messages/fa.json";
import { signIn } from "./helpers";

test("a buyer orders a part, gets the invoice PDF, and staff can cancel it", async ({ page, browser }) => {
  await signIn(page, "buyer");

  // Start from an empty cart so earlier runs can't affect checkout.
  await page.goto("/cart");
  const remove = page.getByRole("button", { name: new RegExp(`^${en.Cart.remove}: `) });
  while ((await remove.count()) > 0) {
    const before = await remove.count();
    await remove.first().click();
    await expect(remove).toHaveCount(before - 1);
  }

  // Add the first priced, in-stock part from the catalog (many parts are "price on request").
  await page.goto("/products");
  const links = await page.locator('main a[href^="/products/"]').evaluateAll((as) => [...new Set(as.map((a) => a.getAttribute("href") ?? ""))]);
  let added = false;
  for (const href of links.filter(Boolean)) {
    await page.goto(href);
    const add = page.getByRole("button", { name: en.AddToCart.add });
    if ((await add.count()) === 0 || !(await add.isEnabled())) continue;
    await add.click();
    await expect(page.getByText(en.AddToCart.added)).toBeVisible();
    added = true;
    break;
  }
  expect(added, "no priced, in-stock product in the catalog").toBe(true);

  await page.goto("/cart");
  await page.getByRole("link", { name: en.Cart.checkout }).click();
  await expect(page).toHaveURL(/\/checkout$/);
  const fullName = page.getByLabel(en.Checkout.fields.fullName).first();
  if (!(await fullName.inputValue())) {
    await fullName.fill("E2E Buyer");
    await page.getByLabel(en.Checkout.fields.line1).first().fill("1 Test Street");
    await page.getByLabel(en.Checkout.fields.city).first().fill("Tehran");
  }
  await page.getByRole("button", { name: en.Checkout.place }).click();

  await expect(page).toHaveURL(/\/checkout\/confirmation/);
  await expect(page.getByRole("heading", { name: en.Confirmation.title })).toBeVisible();
  const orderNumber = (await page.getByText(/^VX-\d{4}-\d{6}$/).first().textContent())?.trim() ?? "";
  expect(orderNumber).toMatch(/^VX-\d{4}-\d{6}$/);

  await page.getByRole("link", { name: en.Confirmation.viewOrder }).click();
  await expect(page).toHaveURL(/\/account\/orders\/[^/]+$/);
  const orderId = new URL(page.url()).pathname.split("/").pop() ?? "";
  await expect(page.getByText(orderNumber).first()).toBeVisible();

  const pdf = await page.request.get(`/account/orders/${orderId}/invoice`);
  expect(pdf.status()).toBe(200);
  expect(pdf.headers()["content-type"]).toContain("application/pdf");
  expect((await pdf.body()).subarray(0, 4).toString()).toBe("%PDF");

  // Clean up as staff: cancelling returns the stock.
  const staff = await browser.newPage();
  try {
    await signIn(staff, "admin");
    await staff.goto(`/admin/orders/${orderId}`);
    staff.once("dialog", (d) => d.accept());
    await staff.getByRole("button", { name: fa.Admin.orders.cancelOrder }).click();
    await expect(staff.getByText(fa.Admin.orders.finalStatus)).toBeVisible();
  } finally {
    await staff.close();
  }
});
