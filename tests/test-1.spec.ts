import { test, expect } from "@playwright/test";

test("test", async ({ page }) => {
  await page.goto("http://localhost:5174/");
  await page.locator('input[name="username"]').click();
  await page.locator('input[name="username"]').fill("gclaure@");
  await page.locator('input[name="username"]').press("Alt+ControlOrMeta+@");
  await page.locator('input[name="username"]').fill("gclaure@gmail.com");
  await page.locator('input[name="username"]').press("Tab");
  await page.locator('input[name="password"]').fill("admin123");
  await page.getByRole("button", { name: "Ingresar" }).click();
  await page.getByRole("button", { name: "open drawer" }).click();
  await page.getByRole("button", { name: "Productos" }).click();
  await page
    .locator(
      ".MuiBackdrop-root.MuiModal-backdrop.css-i9fmh8-MuiBackdrop-root-MuiModal-backdrop"
    )
    .click();
  await page.getByRole("button", { name: "Registrar Nuevo Producto" }).click();
  await page.locator(".select__input-container").click();
  await page.locator("#react-select-5-input").fill("repro");
  await page
    .getByRole("option", { name: "SALUD SEXUAL Y REPRODUCTIVA" })
    .click();
  await page.locator("#react-select-5-input").fill("suple");
  await page.getByRole("option", { name: "SUPLEMENTOS Y VITAMINAS" }).click();
  await page.locator('input[name="unitPriceSale"]').click();
});
