import { test, expect, Page } from "@playwright/test";
import data from "../../fixtures/miTienda/data.json";
import dinamicData from "../../fixtures/miTienda/dinamicData.json";
import * as utils from "../../support/utils";

export async function login(
  page: Page,
  email?: string,
  password?: string
): Promise<void> {
  const defaultEmail = data.email;
  const defaultPassword = data.password;

  const finalEmail = email ?? defaultEmail;
  const finalPassword = password ?? defaultPassword;

  await page.goto(data.URL);
  await expect(page.locator('input[name="username"]')).toBeVisible();
  await page.locator('input[name="username"]').fill(finalEmail);
  await page.locator('input[name="password"]').fill(finalPassword);
  await page.getByRole("button", { name: "Ingresar" }).click();
  await expect(page).toHaveURL(/.*\/dashboard\/statistics/);
}

export async function registerSupplier(
  page: Page,
  name?: string
): Promise<void> {
  const defaultName = utils.getRandomStringFromArray(dinamicData.supplierName);
  const finalName = name ?? defaultName;

  await this.openMenuSection(data.menuSection.supplier, page);
  await expect(page).toHaveURL(/.*\/dashboard\/supplier/);
  await page
    .getByRole("button", { name: data.registerButton.supplier })
    .click();
  await page.locator('input[name="name"]').fill(finalName);
  await page
    .locator('input[name="nit"]')
    .fill(utils.generateRandomNumberInRange(100000, 9999999999999).toString());
  await page
    .locator('input[name="contact"]')
    .fill(utils.generateRandomNumberInRange(60000000, 79999999).toString());
  await page
    .locator('input[name="mail"]')
    .fill(utils.getRandomStringFromArray(dinamicData.email));
  await page
    .locator('input[name="webSite"]')
    .fill(utils.getRandomStringFromArray(dinamicData.supplierWebsite));
  await page
    .locator('textarea[name="address"]')
    .fill(utils.getRandomStringFromArray(dinamicData.location));
  await page.getByRole("button", { name: data.button.register }).click();
}

export async function registerCategory(
  page: Page,
  category?: string,
  description?: string
): Promise<void> {
  const { label, description: desc } = utils.getRandomLabelWithDescription(
    dinamicData.pharmacyCategoryDescriptions
  );
  const finalCategory = category ?? label;
  const finalDescription = description ?? desc;
  await this.openMenuSection(data.menuSection.category, page);
  await expect(page).toHaveURL(/.*\/dashboard\/category/);
  await page
    .getByRole("button", { name: data.registerButton.category })
    .click();
  await page.locator('input[name="name"]').fill(finalCategory);
  await page.locator('textarea[name="description"]').fill(finalDescription);
  await page.getByRole("button", { name: "Registrar" }).click();
  await page.getByRole("button", { name: "Cerrar" }).click();
}

export async function registerUnitOfMeasure(
  page: Page,
  unitOfMeasure?: string,
  hasBilling?: boolean
): Promise<void> {
  const defaultUnitOfMeasure = utils.getRandomStringFromArray(
    dinamicData.unitOfMeasure
  );
  const finalUnitOfMeasure = unitOfMeasure ?? defaultUnitOfMeasure;

  await this.openMenuSection(data.menuSection.unit_of_measure, page);
  await expect(page).toHaveURL(/.*\/dashboard\/unit_of_measure/);
  await page
    .getByRole("button", { name: data.registerButton.unit_of_measure })
    .click();
  if (hasBilling) {
    await page.locator("#react-select-3-input").fill(finalUnitOfMeasure);
    await page
      .getByRole("option", { name: finalUnitOfMeasure, exact: true })
      .click();
  }
  await page.getByRole("textbox").fill(finalUnitOfMeasure);
  await page.getByRole("button", { name: data.button.register }).click();
  await page.getByRole("button", { name: "Cerrar" }).click();
}

export async function registerStoreHouse(
  page: Page,
  name?: string,
  location?: string
): Promise<void> {
  const defaultName = utils.getRandomStringFromArray(dinamicData.supplierName);
  const defaultLocation = utils.getRandomStringFromArray(dinamicData.location);
  const finalName = name ?? defaultName;
  const finalLocation = location ?? defaultLocation;

  await this.openMenuSection(data.menuSection.store_house, page);
  await expect(page).toHaveURL(/.*\/dashboard\/store_house/);
  await page
    .getByRole("button", { name: data.registerButton.store_house })
    .click();
  await page.locator('input[name="name"]').fill(finalName);
  await page
    .getByRole("spinbutton")
    .fill(utils.generateRandomNumberInRange(60000000, 79999999).toString());
  await page.locator('input[name="location"]').fill(finalLocation);
  await page
    .locator('input[name="inCharge"]')
    .fill(
      utils.getRandomStringFromArray(dinamicData.name) +
        " " +
        utils.getRandomStringFromArray(dinamicData.lastName)
    );
  await page
    .locator('textarea[name="description"]')
    .fill(utils.getRandomStringFromArray(dinamicData.description));
  await page.getByRole("button", { name: data.button.register }).click();
}

export async function registerBranch(
  page: Page,
  name?: string,
  contact?: string,
  location?: string
): Promise<void> {
  const defaultName = utils.getRandomStringFromArray(dinamicData.supplierName);
  const defaultContact = utils
    .generateRandomNumberInRange(60000000, 79999999)
    .toString();
  const defaultLocation = utils.getRandomStringFromArray(dinamicData.location);
  const finalName = name ?? defaultName;
  const finalContact = contact ?? defaultContact;
  const finalLocation = location ?? defaultLocation;

  await this.openMenuSection(data.menuSection.branch, page);
  await expect(page).toHaveURL(/.*\/dashboard\/branch/);
  await page.getByRole("button", { name: data.registerButton.branch }).click();
  await page.locator('input[name="name"]').fill(finalName);
  await page.getByRole("spinbutton").fill(finalContact);
  await page.locator('input[name="location"]').fill(finalLocation);
  await page.getByRole("button", { name: data.button.register }).click();
  await expect(
    page.getByRole("dialog", { name: "¡El registro ha sido exitoso!" })
  ).toBeVisible();
  await page.getByRole("button", { name: "Cerrar" }).click();
}

export async function registerPointOfSale(
  page: Page,
  name?: string,
  description?: string
): Promise<void> {
  const defaultName = utils.getRandomStringFromArray(dinamicData.supplierName);
  const defaultDescription = utils.getRandomStringFromArray(
    dinamicData.description
  );
  const finalName = name ?? defaultName;
  const finalDescription = description ?? defaultDescription;

  await this.openMenuSection(data.menuSection.point_of_sale, page);
  await expect(page).toHaveURL(/.*\/dashboard\/point_of_sale/);
  await page
    .getByRole("button", { name: data.registerButton.point_of_sale })
    .click();
  await page.locator('input[name="name"]').fill(finalName);
  await page.locator('textarea[name="description"]').fill(finalDescription);
  await page.getByRole("button", { name: data.button.register }).click();
  await expect(
    page.getByRole("dialog", { name: "¡El registro ha sido exitoso!" })
  ).toBeVisible();
  await page.getByRole("button", { name: "Cerrar" }).click();
}

export async function registerClient(
  page: Page,
  name?: string,
  documentType?: string,
  documentNumber?: string
): Promise<void> {
  const defaultName =
    utils.getRandomStringFromArray(dinamicData.name) +
    " " +
    utils.getRandomStringFromArray(dinamicData.lastName);
  const defaultDocumentType = utils.getRandomStringFromArray(
    dinamicData.documentType
  );
  const defaultDocumentNumber = utils.generateRandomNumberInRange(
    10000000,
    99999999999999
  );
  const finalName = name ?? defaultName;
  const finalDocumentType = documentType ?? defaultDocumentType;
  const finalDocumentNumber = documentNumber ?? defaultDocumentNumber;

  await this.openMenuSection(data.menuSection.client, page);
  await expect(page).toHaveURL(/.*\/dashboard\/client/);
  await page.getByRole("button", { name: data.registerButton.client }).click();
  await page.locator('input[name="name"]').fill(finalName);
  await page.locator("#react-select-3-input").fill(finalDocumentType);
  await page
    .getByRole("option", { name: finalDocumentType, exact: true })
    .click();
  await page
    .locator('input[name="documentNumber"]')
    .fill(finalDocumentNumber.toString());
  await page
    .locator('input[name="complement"]')
    .fill(utils.getRandomStringFromArray(dinamicData.departamentComplement));
  await page
    .getByRole("spinbutton")
    .fill(utils.generateRandomNumberInRange(60000000, 79999999).toString());
  await page
    .locator('input[name="email"]')
    .fill(utils.getRandomStringFromArray(dinamicData.email));
  await page.getByRole("button", { name: data.button.register }).click();
  await expect(
    page.getByRole("dialog", { name: "¡El registro ha sido exitoso!" })
  ).toBeVisible();
  await page.getByRole("button", { name: "Cerrar" }).click();
}

export async function registerProduct(
  page: Page,
  SIATCode?: string,
  productName?: string,
  unitOfMeasure?: string,
  category?: string[],
  unitPrice?: string,
  descriptionProduct?: string,
  image?: string,
  hasBilling?: boolean
): Promise<void> {
  const defaultSIATCode = utils.getRandomStringFromArray(dinamicData.SIATCode);
  const aliases = {
    nameProduct: "nameProduct",
    unitOfMeasure: "unitOfMeasure",
    category: "category",
    unitPrice: "unitPrice",
    descriptionProduct: "descriptionProduct",
    image: "image",
  };

  const randomProduct = utils.getRandomEntryWithAliases(
    dinamicData.pharmacyProduct,
    aliases
  );
  const {
    nameProduct: defaultProductName,
    unitOfMeasure: defaultUnitOfMeasure,
    category: defaultCategory,
    unitPrice: defaultUnitPrice,
    descriptionProduct: defaultDescriptionProduct,
    image: defaultImage,
  } = randomProduct;
  const finalSIATCode = SIATCode ?? defaultSIATCode;
  const finalProductName = productName ?? defaultProductName;
  const finalUnitOfMeasure = unitOfMeasure ?? defaultUnitOfMeasure;
  const finalCategory = category ?? defaultCategory;
  const finalUnitPrice = unitPrice ?? defaultUnitPrice;
  const finalDescriptionProduct =
    descriptionProduct ?? defaultDescriptionProduct;
  const finalImage = image ?? defaultImage;

  await this.openMenuSection(data.menuSection.product, page);
  await expect(page).toHaveURL(/.*\/dashboard\/product/);
  await page.getByRole("button", { name: data.registerButton.product }).click();
  if (hasBilling) {
    await page.locator("#react-select-3-input").fill(finalSIATCode);
    await page
      .getByRole("option", { name: finalSIATCode, exact: true })
      .click();
    await page.locator("#react-select-4-input").fill(finalUnitOfMeasure);
    await page
      .getByRole("option", { name: finalUnitOfMeasure, exact: true })
      .click();
    await this.selectMultipleOptions(
      page,
      "#react-select-5-input",
      finalCategory
    );
  } else {
    await page.locator("#react-select-3-input").fill(finalUnitOfMeasure);
    await page
      .getByRole("option", { name: finalUnitOfMeasure, exact: true })
      .click();
    await this.selectMultipleOptions(
      page,
      "#react-select-4-input",
      finalCategory
    );
  }
  await page.locator('input[name="name"]').fill(finalProductName);
  await page
    .locator('input[name="unitPriceSale"]')
    .fill(finalUnitPrice.toString());
  await page
    .locator('input[name="stock"]')
    .fill(utils.generateRandomNumberInRange(15, 99).toString());
  await page
    .locator('textarea[name="description"]')
    .fill(finalDescriptionProduct);
  /*await page
    .locator('input[type="file"]')
    .setInputFiles("fixtures/images/A5535g.png");*/
  await page.getByRole("button", { name: data.button.register }).click();
  await expect(
    page.getByRole("dialog", { name: "¡El registro ha sido exitoso!" })
  ).toBeVisible();
  await page.getByRole("button", { name: "Cerrar" }).click();
}

export async function selectProducts(
  page: Page,
  products: Array<{ name: string; quantity: number; discount: number }>
): Promise<void> {
  for (const product of products) {
    await page
      .getByRole("searchbox", { name: "Buscar por nombre" })
      .fill(product.name);
    await page
      .getByRole("row", { name: `Producto ${product.name}` })
      .getByRole("button")
      .click();
    await page.getByRole("searchbox", { name: "Buscar por nombre" }).clear();
  }
}

export async function fillProductDetails(
  page: Page,
  products: Array<{ name: string; quantity: number; discount: number }>
): Promise<void> {
  for (let i = 0; i < products.length; i++) {
    const product = products[i];
    await page.locator(`input[name="saleDetail[${i}].quantity"]`).click();
    await page
      .locator(`input[name="saleDetail[${i}].quantity"]`)
      .fill(product.quantity.toString());

    const discountInput = page.locator(
      `input[name="saleDetail[${i}].discount"]`
    );
    await discountInput.click();
    await discountInput.fill(product.discount.toString());
    await discountInput.press("Tab");
    await page.waitForTimeout(500);
  }
}

export async function registerSale(
  page: Page,
  saleType?: string,
  pointOfSale?: string,
  paymentMethod?: string,
  client?: string,
  products?: Array<{ name: string; quantity: number; discount: number }>,
  discount?: number,
  hasBilling?: boolean
): Promise<void> {
  const finalSaleType =
    saleType ?? utils.getRandomStringFromArray(dinamicData.saleType);
  const finalPointOfSale = pointOfSale ?? "CASA MATRIZ";
  const finalPaymentMethod =
    paymentMethod ?? utils.getRandomStringFromArray(dinamicData.paymentMethod);

  await this.openMenuSection(data.menuSection.sale, page);
  await expect(page).toHaveURL(/.*\/dashboard\/sale/);
  if (hasBilling) {
    await page.locator("input[type='text']").nth(1).fill(finalSaleType);
    await page
      .getByRole("option", { name: finalSaleType, exact: true })
      .click();
  } else {
    const saleTypeToUse = ["NOTA DE VENTA", "PROFORMA"].includes(finalSaleType)
      ? finalSaleType
      : "NOTA DE VENTA";
    await page.locator("input[type='text']").nth(1).fill(saleTypeToUse);
    await page
      .getByRole("option", { name: saleTypeToUse, exact: true })
      .click();
  }
  await page.locator("input[type='text']").nth(2).fill(finalPointOfSale);
  await page.getByRole("option", { name: finalPointOfSale }).click();
  const isProforma = finalSaleType === "PROFORMA";
  if (!isProforma) {
    await page.locator("input[type='text']").nth(3).fill(finalPaymentMethod);
    await page.getByRole("option", { name: finalPaymentMethod }).click();
  }
  if (client !== undefined) {
    await page.locator("input[type='text']").nth(4).fill(client.toString());
    await page.getByRole("option", { name: client.toString() }).click();
  } else {
    await page.getByRole("checkbox").click();
  }
  if (products?.length) {
    await selectProducts(page, products);
    await fillProductDetails(page, products);
  }
  if (discount) {
    await page
      .locator('input[name="globalDiscount"]')
      .fill(discount.toString());
  }
  await page.locator(".option-buttons>button").click();
  await expect(
    page.getByRole("button", { name: "Sí, registrar" })
  ).toBeVisible();
  await page.getByRole("button", { name: "Sí, registrar" }).click();
  await page.reload();
  await page.waitForLoadState("networkidle");
}

export async function openMenuSection(
  option: string,
  page: Page
): Promise<void> {
  if (!(await page.getByRole("button", { name: option }).isVisible())) {
    await page.getByRole("button", { name: "open drawer" }).click();
  }
  await page.getByRole("button", { name: option }).click();
  await page.click("body");
}

export async function selectMultipleOptions(
  page: Page,
  selector: string,
  options: string | string[]
): Promise<void> {
  if (Array.isArray(options)) {
    for (const option of options) {
      await page.locator(selector).fill(option);
      await page.getByRole("option", { name: option, exact: true }).click();
    }
  } else {
    await page.locator(selector).fill(options);
    await page.getByRole("option", { name: options, exact: true }).click();
  }
}
