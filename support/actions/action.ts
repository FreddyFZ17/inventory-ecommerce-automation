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
  await expect(page.getByRole("button", { name: "Cerrar" })).toBeVisible();
  await page.getByRole("button", { name: "Cerrar" }).click();
  await page.getByRole("searchbox", { name: "Buscar" }).fill(finalName);
  await expect(
    page.getByText(finalName.toUpperCase(), { exact: true })
  ).toBeVisible();
  console.log(`Proveedor registrado: ${finalName}`);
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
  await expect(page.getByRole("button", { name: "Cerrar" })).toBeVisible();
  await page.getByRole("button", { name: "Cerrar" }).click();
  await page.locator("input[class='search']").fill(finalCategory);
  await expect(
    page.getByText(finalCategory.toUpperCase(), { exact: true })
  ).toBeVisible();
  console.log(`Categoría registrada: ${finalCategory}`);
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
  await expect(
    page.getByText(finalUnitOfMeasure.toUpperCase(), { exact: true })
  ).toBeVisible();
  console.log(`Unidad de medida registrada: ${finalUnitOfMeasure}`);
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
  await expect(page.getByRole("button", { name: "Cerrar" })).toBeVisible();
  await page.getByRole("button", { name: "Cerrar" }).click();
  await page.locator("input[class='search']").fill(finalName);
  await expect(
    page.getByText(finalName.toUpperCase(), { exact: true })
  ).toBeVisible();
  console.log(`Almacén registrado: ${finalName}`);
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
  await expect(page.getByRole("button", { name: "Cerrar" })).toBeVisible();
  await page.getByRole("button", { name: "Cerrar" }).click();
  await expect(
    page.getByText(finalName.toUpperCase(), { exact: true })
  ).toBeVisible();
  console.log(`Sucursal registrada: ${finalName}`);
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
  await expect(page.getByRole("button", { name: "Cerrar" })).toBeVisible();
  await page.getByRole("button", { name: "Cerrar" }).click();
  await page.locator("input[class='search']").fill(finalName);
  await expect(
    page.getByText(finalName.toUpperCase(), { exact: true })
  ).toBeVisible();
  console.log(`Punto de venta registrado: ${finalName}`);
}

export async function registerClient(
  page: Page,
  name?: string,
  documentType?: string,
  documentNumber?: string
): Promise<{ finalDocumentNumber: string | number; finalName: string }> {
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
    .locator('input[name="contact"]')
    .fill(utils.generateRandomNumberInRange(60000000, 79999999).toString());
  await page
    .locator('input[name="email"]')
    .fill(utils.getRandomStringFromArray(dinamicData.email));
  await page.getByRole("button", { name: data.button.register }).click();
  await expect(page.getByRole("button", { name: "Cerrar" })).toBeVisible();
  await page.getByRole("button", { name: "Cerrar" }).click();
  await page
    .locator("input[class='search']")
    .fill(finalDocumentNumber.toString());
  await expect(
    page.getByText(finalDocumentNumber.toString().toUpperCase(), {
      exact: true,
    })
  ).toBeVisible();
  console.log(`Cliente registrado: ${finalDocumentNumber}, ${finalName}`);
  return {
    finalDocumentNumber,
    finalName,
  };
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
  await expect(page.getByRole("button", { name: "Cerrar" })).toBeVisible();
  await page.getByRole("button", { name: "Cerrar" }).click();
  await page.locator("input[class='search']").fill(finalProductName);
  await expect(
    page.getByText(finalProductName.toUpperCase(), { exact: true })
  ).toBeVisible();
  console.log(`Producto registrado: ${finalProductName}`);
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
    const quantityInput = page.locator(
      `input[name="saleDetail[${i}].quantity"]`
    );
    if ((await quantityInput.count()) === 0) {
      // Si el input no existe, salta este producto
      continue;
    }
    await quantityInput.click();
    await quantityInput.fill(product.quantity.toString());

    const discountInput = page.locator(
      `input[name="saleDetail[${i}].discount"]`
    );
    await discountInput.click();
    await discountInput.fill(product.discount.toString());
    await discountInput.press("Tab");
  }
  console.log("Ventas realizadas correctamente con los productos:", products);
}

export async function registerSale(
  page: Page,
  saleType?: string,
  pointOfSale?: string,
  paymentMethod?: string,
  clientId?: string, // <-- ID para registrar la venta
  clientName?: string,
  products?: Array<{
    name: string;
    quantity: number;
    price: number;
    discount: number;
  }>,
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
  if (clientId !== undefined) {
    await page.locator("input[type='text']").nth(4).fill(clientId.toString());
    await page.getByRole("option", { name: clientId.toString() }).click();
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
  // --- VALIDACIÓN EN LISTA DE VENTAS ---
  await this.openMenuSection(data.menuSection.sale, page);
  await utils.safeClick(page.getByText("Lista de ventas"));
  await utils.safeFill(
    page.getByPlaceholder("Buscar por nombre"),
    clientName?.toString() ?? ""
  );

  // Calcula el total de la venta (suma de productos menos descuento global)
  let totalSale = 0;
  if (products?.length) {
    totalSale = products.reduce(
      (acc, prod) =>
        acc + (prod.quantity * (prod.price ?? 1) - (prod.discount ?? 0)),
      0
    );
    if (discount) {
      totalSale -= discount;
    }
    totalSale = +totalSale.toFixed(2);
  }

  // Normaliza el nombre y el total para la búsqueda
  const normalizedName = clientName?.trim().toUpperCase() ?? "";

  const totalStr =
    totalSale % 1 === 0 ? totalSale.toFixed(0) : totalSale.toString();

  // Obtiene el texto de la primera fila de ventas (nth(1))
  const rowText =
    (await page.locator("div[role='row']").nth(1).textContent()) ?? "";
  console.log("Texto de la fila:", rowText);

  // Valida que la fila contenga los datos esperados
  expect(rowText).toContain(normalizedName);
  expect(rowText).toContain(finalSaleType);

  // Obtiene el total mostrado en la UI
  const uiTotalText = await page
    .locator('div[data-column-id="9"][role="cell"]')
    .first()
    .textContent();
  const uiTotal = parseFloat(uiTotalText?.replace(/[^\d.-]/g, "") ?? "0");

  // Compara el total calculado con el total mostrado
  expect(uiTotal).toBeCloseTo(totalSale, 2);

  console.log(
    `Venta validada para cliente: ${normalizedName}, tipo: ${finalSaleType}, total calculado: ${totalSale}, total UI: ${uiTotal}`
  );
}
//falla
export async function registerOrder(
  page: Page,
  supplier?: string,
  storeHouse?: string,
  paymentType?: string,
  products?: Array<{
    name: string;
    quantity: number;
    purchasePrice: number;
    salePrice: number;
    discount?: number;
  }>
): Promise<void> {
  const finalPaymentType = paymentType ?? "CONTADO";
  const finalSupplier = supplier ?? "ALIMENTOS TARUMA";
  const finalStoreHouse = storeHouse ?? "ALMACÉN SECUNDARIO";

  await this.openMenuSection(data.menuSection.purchase, page);
  await expect(page).toHaveURL(/.*\/dashboard\/purchase/);
  await utils.safeClick(page.getByText(data.registerButton.purchase));

  // Proveedor
  await page
    .locator("//label[contains(.,'Proveedor')]/following-sibling::div//input")
    .first()
    .fill(finalSupplier);
  await page.getByRole("option", { name: finalSupplier, exact: true }).click();

  // Almacén
  await page
    .locator("//label[contains(.,'Almacén')]/following-sibling::div//input")
    .first()
    .fill(finalStoreHouse);
  await page
    .getByRole("option", { name: finalStoreHouse, exact: true })
    .click();

  // Tipo de pago
  await page
    .locator(
      "//label[contains(.,'Tipo de pago')]/following-sibling::div//input"
    )
    .first()
    .fill(finalPaymentType);
  await page
    .getByRole("option", { name: finalPaymentType, exact: true })
    .click();

  await page.getByRole("button", { name: "Agregar producto" }).click();
  //falla al hacer click sobre un input select de un producto
}

export async function completeLastOrder(
  page: Page,
  supplier?: string,
  products?: Array<{
    name: string;
    quantity: number;
    purchasePrice: number;
  }>
): Promise<void> {
  const finalSupplier = supplier ?? "ALIMENTOS TARUMA";

  // Calcula el total internamente
  let calculatedTotal = 0;
  if (products && products.length) {
    calculatedTotal = products.reduce(
      (acc, p) => acc + p.quantity * p.purchasePrice,
      0
    );
  }

  await this.openMenuSection(data.menuSection.purchase, page);
  await expect(page).toHaveURL(/.*\/dashboard\/purchase/);

  await utils.safeFill(
    page.locator(".select-filter>div>div>div>input"),
    "Pedidos Pendientes"
  );
  await page
    .getByRole("option", { name: "Pedidos Pendientes", exact: true })
    .click();
  await utils.safeClick(page.locator(".datatable-btn-complete").first());

  if (products && products.length) {
    for (const product of products) {
      await page
        .getByRole("row", { name: product.name })
        .getByRole("spinbutton")
        .fill(product.quantity.toString());
    }
  }

  await page.getByRole("button", { name: data.button.register }).click();
  await utils.safeClick(page.getByRole("button", { name: "Cerrar" }));
  await page.reload();
  await page.waitForLoadState("networkidle");
  await utils.safeFill(
    page.locator(".select-filter>div>div>div>input"),
    "Pedidos Completados"
  );
  await utils.safeClick(
    page.getByRole("option", { name: "Pedidos Completados", exact: true })
  );

  const uiTotalText = await page
    .locator("#cell-6-undefined")
    .first()
    .textContent();
  const uiTotal = parseFloat(uiTotalText?.replace(/[^\d.-]/g, "") ?? "0");
  expect(uiTotal).toBeCloseTo(calculatedTotal, 2);
}

export async function openMenuSection(
  option: string,
  page: Page
): Promise<void> {
  await page.reload(); //mejorar esto
  if (!(await page.getByRole("button", { name: option }).isVisible())) {
    await utils.safeClick(page.getByRole("button", { name: "open drawer" }));
  }
  await utils.safeClick(page.getByRole("button", { name: option }));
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

export async function ensureMainBranchSelected(page: Page): Promise<void> {
  const currentBranch = await page
    .locator("input[type='text']")
    .nth(0)
    .inputValue();
  if (currentBranch.trim().toUpperCase() !== "CASA MATRIZ") {
    await utils.safeFill(
      page.locator("input[type='text']").nth(0),
      "CASA MATRIZ"
    );
    await utils.safeClick(page.getByRole("option", { name: "CASA MATRIZ" }));
    await page.reload();
    await page.waitForLoadState("networkidle");
  }
}

export function generateRandomOrderProducts(
  productNames: string[],
  minQuantity = 100,
  maxDiscountPercent = 90
): Array<{
  name: string;
  quantity: number;
  purchasePrice: number;
  salePrice: number;
  discount: number;
}> {
  return productNames.map((name) => {
    const salePrice = Math.floor(Math.random() * 91) + 10;
    const purchasePrice = +(salePrice * (0.9 - Math.random() * 0.2)).toFixed(2);
    const quantity = Math.floor(Math.random() * 101) + minQuantity;
    const subtotal = purchasePrice * quantity;
    const maxDiscount = subtotal * (maxDiscountPercent / 100);
    const discount = +(Math.random() * maxDiscount).toFixed(2);

    return {
      name,
      quantity,
      purchasePrice,
      salePrice,
      discount,
    };
  });
}
