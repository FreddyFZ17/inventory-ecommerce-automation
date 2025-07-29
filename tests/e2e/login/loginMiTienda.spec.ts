import { test, expect } from "@playwright/test";
import data from "../../../fixtures/miTienda/data.json";

test('Log In To "My Store"', async ({ page }) => {
  await page.goto(data.URL);
  await expect(page.locator('input[name="username"]')).toBeVisible();
  await page.locator('input[name="username"]').fill(data.email);
  await page.locator('input[name="password"]').fill(data.password);
  await page.locator('button[class="loginSubmit"]').click();
  await expect(page.getByRole("button", { name: "User Avatar" })).toBeVisible();
});
