import { expect } from "@playwright/test";

// Navega y añade productos al carrito
export async function addProductsToCart(ecommercePage, products, utils) {
  for (const { name } of products) {
    await ecommercePage
      .getByRole("searchbox", { name: "Buscar productos..." })
      .fill(name);
    await ecommercePage
      .getByRole("searchbox", { name: "Buscar productos..." })
      .press("Enter");
    await expect(
      ecommercePage.getByText(name.toUpperCase(), { exact: true })
    ).toBeVisible();
    await utils.safeClick(
      ecommercePage.getByText(name.toUpperCase(), { exact: true })
    );
    await utils.safeClick(
      ecommercePage.getByRole("button", { name: "AGREGAR AL CARRITO" })
    );
  }
  await utils.safeClick(
    ecommercePage.getByRole("button", { name: "Ver carrito" })
  );
  await utils.safeClick(
    ecommercePage.getByRole("button", { name: "Finalizar Compra" })
  );
}

// Selecciona cantidades y calcula el total esperado
export async function selectQuantitiesAndCalculateTotal(
  ecommercePage,
  products,
  utils
) {
  let expectedTotal = 0;
  for (const { name, unitPrice } of products) {
    const upperProductName = name.toUpperCase();
    const escapedProductName = upperProductName.replace(
      /[-\/\\^$*+?.()|[\]{}]/g,
      "\\$&"
    );
    const dynamicRegex = new RegExp(`^${escapedProductName}\\(0\\)-\\+$`);
    const spinButtonLocator = ecommercePage
      .locator("div")
      .filter({ hasText: dynamicRegex })
      .getByRole("spinbutton");
    const randomQty = utils.generateRandomNumberInRange(1, 10);
    await utils.safeFill(spinButtonLocator, randomQty.toString());
    const subtotal = +(randomQty * unitPrice).toFixed(2);
    expectedTotal += subtotal;
  }
  return +expectedTotal.toFixed(2);
}

// Llena el formulario de compra
export async function fillPurchaseForm(ecommercePage, dinamicData, utils) {
  const name = utils.getRandomStringFromArray(dinamicData.name);
  const lastName = utils.getRandomStringFromArray(dinamicData.lastName);
  const email = utils.getRandomStringFromArray(dinamicData.email);
  const phone = utils.generateRandomNumber(8);
  const documentNumber = utils.generateRandomNumber(7);
  const documentType = utils.getRandomStringFromArray(dinamicData.documentType);
  const address = utils.getRandomStringFromArray(dinamicData.location);
  const homeDelivery = true;

  await utils.safeClick(
    ecommercePage.getByRole("button", { name: "Finalizar Compra" }).nth(1)
  );
  await utils.safeFill(
    ecommercePage.locator("input[type='text']").nth(0),
    name
  );
  await utils.safeFill(
    ecommercePage.locator("input[type='text']").nth(1),
    lastName
  );
  await utils.safeFill(
    ecommercePage.locator(".input-rounded-wrapper>input[type='email']"),
    email
  );
  await utils.safeFill(ecommercePage.locator("input[type='tel']"), phone);
  await utils.safeFill(
    ecommercePage.locator("input[type='text']").nth(2),
    documentNumber.toString()
  );
  await ecommercePage.getByText("CI", { exact: true }).click();
  if (documentType !== "CI") {
    await ecommercePage.getByText(documentType, { exact: true }).click();
  }
  await utils.safeFill(
    ecommercePage.locator(".input-rounded-wrapper-textarea>textarea"),
    address
  );
  if (!homeDelivery) {
    await ecommercePage.getByText("Envío a Domicilio").click();
    await ecommercePage.getByText("Recoger en Tienda").click();
  }
  await utils.safeClick(
    ecommercePage.getByRole("button", { name: "Continuar", exact: true })
  );
  await expect(
    ecommercePage.getByRole("button", { name: "Continuar", exact: true })
  ).toBeVisible();
  await utils.safeClick(
    ecommercePage.getByRole("button", { name: "Continuar", exact: true })
  );
  const receiptNumber = utils.generateRandomNumber(14);
  await utils.safeFill(
    ecommercePage.locator("input[type='text']"),
    receiptNumber
  );
  await utils.safeClick(
    ecommercePage.getByRole("button", { name: "×" }).nth(1)
  );

  return {
    name,
    lastName,
    email,
    phone,
    documentNumber,
    documentType,
    address,
    receiptNumber,
  };
}

// Validaciones post-compra
export async function validateEcommerceSale(
  page,
  expectedTotal,
  clientData,
  registeredProducts,
  data,
  actions,
  utils
) {
  await page.bringToFront();
  await page.reload();
  await page.waitForLoadState("networkidle");
  await actions.openMenuSection(data.menuSection.ecommerce_sales, page);
  await expect(
    page.locator(".MuiTableCell-root > button").first()
  ).toBeVisible();
  const lastSaleEcommerce = await page
    .locator(".MuiTableBody-root > tr")
    .first()
    .innerText();

  const normalizedName = clientData.name.trim().toUpperCase();
  const saleText = lastSaleEcommerce.toUpperCase();
  const totalMatch =
    saleText.includes(expectedTotal.toString()) ||
    saleText.includes(expectedTotal.toFixed(2));
  const nameMatch = saleText.includes(normalizedName);

  if (!nameMatch || !totalMatch) {
    throw new Error(
      `No se encontró la venta con nombre "${
        clientData.name
      }" y total "${expectedTotal.toFixed(
        2
      )}" en el panel de ventas de ecommerce.`
    );
  }
  const normalizedFullName = `${clientData.name
    .trim()
    .toUpperCase()} ${clientData.lastName.trim().toUpperCase()}`;
  const totalStr =
    expectedTotal % 1 === 0
      ? expectedTotal.toFixed(0)
      : expectedTotal.toString();

  const rowPattern = new RegExp(
    `^\\d+\\s+${normalizedFullName}\\s+${totalStr}`,
    "i"
  );
  const lastSaleRow = page.getByRole("row", { name: rowPattern });
  await expect(
    lastSaleRow.getByRole("button", { name: /detalle/i })
  ).toBeVisible();
  await lastSaleRow.getByRole("button", { name: /detalle/i }).click();

  // Validar datos del cliente
  const expectedClientInfo =
    `Cliente: ${normalizedFullName}` +
    `Email: ${clientData.email}` +
    `Documento: ${clientData.documentNumber}` +
    `Tipo de documento: ${clientData.documentType}` +
    `Tipo de compra: Envío a domicilio` +
    `Contacto: ${clientData.phone}`;

  await expect(page.locator(".MuiDialogContent-root>div").nth(0)).toContainText(
    expectedClientInfo
  );

  // Validar productos
  const tbodyLocator = page.locator(".MuiDialogContent-root>div>table>tbody");
  for (const { name } of registeredProducts) {
    await expect(tbodyLocator).toContainText(name.toUpperCase());
  }
  // Validar total
  await expect(page.locator(".MuiDialogContent-root>div").nth(1)).toContainText(
    `Total con descuento: ${expectedTotal.toString()}`
  );

  await page.getByRole("button", { name: "Cerrar" }).click();
  await expect(
    lastSaleRow.getByRole("button", { name: /aceptar/i })
  ).toBeVisible();
  await lastSaleRow.getByRole("button", { name: /aceptar/i }).click();
  await utils.safeClick(page.getByRole("button", { name: "Confirmar" }));
  await utils.safeClick(page.getByRole("button", { name: "OK" }));

  // Validar que la venta de ecommerce esté en el listado de ventas generales
  await actions.openMenuSection(data.menuSection.sale, page);
  await utils.safeClick(page.getByText("Lista de ventas"));
  await utils.safeFill(
    page.getByPlaceholder("Buscar por nombre"),
    clientData.name
  );

  const rowRegex = new RegExp(
    `${normalizedFullName}.*ECOMMERCE.*${totalStr}`,
    "i"
  );
  await expect(page.locator(".rdt_TableRow").first()).toContainText(rowRegex);
}

// Flujo principal que llama a las funciones separadas
export async function ensureEcommerceFlow(
  context,
  page,
  request,
  authToken,
  branchId,
  registeredProductNames,
  registeredProducts,
  dinamicData,
  data,
  utils,
  actions,
  apiActions
) {
  const ecommercePage = await context.newPage();
  await ecommercePage.goto(data.URLEcommerce);
  await expect(ecommercePage).toHaveURL(data.URLEcommerce);

  const productsFromAPI = await apiActions.getProductNamesAndIds(
    request,
    authToken,
    branchId
  );
  const ecommerceProducts = productsFromAPI
    .filter((p) =>
      registeredProductNames.some(
        (regName) =>
          regName.toLowerCase().trim() === p.name.toLowerCase().trim()
      )
    )
    .map((p) => ({
      name: p.name,
      unitPrice: Number(p.unitPriceSale),
    }));

  await addProductsToCart(ecommercePage, ecommerceProducts, utils);
  const expectedTotal = await selectQuantitiesAndCalculateTotal(
    ecommercePage,
    ecommerceProducts,
    utils
  );
  const clientData = await fillPurchaseForm(ecommercePage, dinamicData, utils);
  await validateEcommerceSale(
    page,
    expectedTotal,
    clientData,
    registeredProducts,
    data,
    actions,
    utils
  );
}
