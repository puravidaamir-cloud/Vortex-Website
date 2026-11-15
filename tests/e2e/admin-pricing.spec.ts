import { expect, test } from "@playwright/test";
import fa from "../../messages/fa.json";
import { signIn } from "./helpers";

const t = fa.Admin.pricing;

test("staff update a price in the bulk table, then put it back", async ({ page }) => {
  await signIn(page, "admin");
  await page.goto("/admin/pricing");

  // First product that already has a price (its input placeholder shows it).
  const inputs = page.getByRole("textbox", { name: new RegExp(`^${t.new}: `) });
  await expect(inputs.first()).toBeVisible();
  let label = "";
  let original = "";
  for (const candidate of await inputs.all()) {
    original = (await candidate.getAttribute("placeholder")) ?? "";
    if (original) {
      label = (await candidate.getAttribute("aria-label")) ?? "";
      break;
    }
  }
  expect(original, "no priced product in the pricing table").not.toBe("");
  const updated = (Number(original) + 1000).toFixed(2);

  // Put the price back even if an assertion below fails.
  test.info().annotations.push({ type: "price", description: `${label} ${original} -> ${updated}` });
  const save = async (value: string) => {
    await page.getByRole("textbox", { name: label, exact: true }).fill(value);
    await page.getByRole("button", { name: t.saveAll }).click();
    await expect(page.getByRole("status")).toContainText("به‌روز شد");
    await page.reload();
    // The table shows the stored price without trailing zeros ("12500000").
    await expect.poll(async () => Number(await page.getByRole("textbox", { name: label, exact: true }).getAttribute("placeholder"))).toBe(Number(value));
  };

  await save(updated);
  await save(original);
});
