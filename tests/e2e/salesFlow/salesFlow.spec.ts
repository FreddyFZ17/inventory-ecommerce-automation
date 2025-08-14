import { test, expect } from "@playwright/test";
import data from "../../../fixtures/miTienda/data.json";
import dinamicData from "../../../fixtures/miTienda/dinamicData.json";
import * as utils from "../../../support/utils";
import * as actions from "../../../support/actions/action";
import * as apiActions from "../../../support/api/apiActions";

test("Sales Flow Automation", async ({ page, request }) => {
  test.setTimeout(200000); // 5 minutos para este test específico
  // LOGIN API
  const authToken = await apiActions.loginApi(
    request,
    data.email,
    data.password
  );
  // Tiene Facturacion?
  const hasBilling = await apiActions.isBillingEnabled(request, authToken);
  if (!hasBilling) {
    console.warn("El usuario no tiene facturación habilitada.");
  }
  // LOGIN UI
  await actions.login(page);
  // --- UNIT MEASURES FLOW ---
  // Obtenermos todas las unidades de medida que faltan de las 5 que son clave
  const missingUnits = await apiActions.verifyUnitMeasuresAvailability(
    request,
    authToken,
    data.requiredUnitMeasures
  );
  // Registrar todas las unidades de medida
  for (const unit of missingUnits) {
    await actions.registerUnitOfMeasure(page, unit, hasBilling);
    await page.reload();
    await page.waitForLoadState("networkidle");
    await actions.openMenuSection(data.menuSection.dashboard, page);
    const notFound = await apiActions.verifyUnitMeasureAdded(
      request,
      authToken,
      unit
    );
    //expect(notFound).toBe(false);
  }

  // --- CATEGORIES FLOW ---
  const requiredCategoryLabels = Object.keys(data.requiredCategories);
  const missingCategories = await apiActions.verifyCategoriesAvailability(
    request,
    authToken,
    requiredCategoryLabels
  );

  for (const label of missingCategories) {
    const description = data.requiredCategories[label];
    await actions.registerCategory(page, label, description);
    await page.reload();
    await page.waitForLoadState("networkidle");
    const notFound = await apiActions.verifyCategoryAdded(
      request,
      authToken,
      label
    );
    //expect(notFound).toBe(false);
  }
  // --- BRANCH FLOW ---
  let branches = await apiActions.getAllBranches(request, authToken);

  let currentBranch = branches.find(
    (b: { name: string }) =>
      b.name.toLowerCase().trim() ===
      data.requiredBranch.name.toLowerCase().trim()
  );

  if (!currentBranch) {
    await actions.registerBranch(
      page,
      data.requiredBranch.name,
      undefined,
      data.requiredBranch.description
    );
    await new Promise((res) => setTimeout(res, 1500));
    branches = await apiActions.getAllBranches(request, authToken);
    currentBranch = branches.find(
      (b: { name: string }) =>
        b.name.toLowerCase().trim() ===
        data.requiredBranch.name.toLowerCase().trim()
    );
    await page.reload();
    await page.waitForLoadState("networkidle");
  }

  if (!currentBranch) {
    throw new Error(
      `No se encontró la sucursal "${data.requiredBranch.name}" después del registro.`
    );
  }

  const branchId = currentBranch.id;
  //CAMBIAMOS DE SUCURSAL
  await page
    .locator("input[type='text']")
    .nth(0)
    .fill(data.requiredBranch.name);
  await page.getByRole("option", { name: data.requiredBranch.name }).click();
  await page.reload();
  await page.waitForLoadState("networkidle");
  // Usa branchId en el resto de tu flujo
  // --- PRODUCTS FLOW ---
  const existingProducts = await apiActions.verifyProductsAvailability(
    request,
    authToken,
    branchId
  );
  const randomProducts = await apiActions.getRandomProducts(3);
  const registeredProductNames: string[] = [];
  const registeredProductData: Array<{ name: string; price: number }> = [];
  const registeredProducts: Array<{ name: string; unitPrice: number }> = [];

  for (const product of randomProducts) {
    const coincidencias = await apiActions.searchProductsByName(
      request,
      authToken,
      branchId,
      product.nameProduct
    );
    const exists = coincidencias.some(
      (item: { nameProduct: string }) =>
        item.nameProduct.toLowerCase().trim() ===
        product.nameProduct.toLowerCase().trim()
    );

    registeredProductNames.push(product.nameProduct);
    registeredProductData.push({
      name: product.nameProduct,
      price: Number(product.unitPrice),
    });

    registeredProducts.push({
      name: product.nameProduct,
      unitPrice: Number(product.unitPrice),
    });

    if (!exists) {
      await actions.registerProduct(
        page,
        hasBilling
          ? utils.getRandomStringFromArray(dinamicData.SIATCode)
          : undefined,
        product.nameProduct,
        product.unitOfMeasure,
        product.category,
        product.unitPrice.toString(),
        product.descriptionProduct,
        undefined,
        hasBilling
      );
      await page.reload();
      await page.waitForLoadState("networkidle");
    }
  }

  // --- CLIENTS FLOW ---
  const existingClients = await apiActions.verifyClientsAvailability(
    request,
    authToken
  );
  const randomClients = await apiActions.getRandomClients(3);
  const clientsToRegister = randomClients.filter(
    (client) =>
      !existingClients.some(
        (existing) => existing.documentNumber === String(client.documentNumber)
      )
  );
  for (const client of clientsToRegister) {
    await actions.registerClient(
      page,
      client.name,
      client.documentType,
      String(client.documentNumber)
    );
    await page.reload();
    await page.waitForLoadState("networkidle");
    const notFound = await apiActions.verifyClientAdded(
      request,
      authToken,
      String(client.documentNumber)
    );
    //expect(notFound).toBe(false);
  }
  // --- POINT OF SALE FLOW ---
  const povExists = await apiActions.verifyPointOfSaleAvailability(
    request,
    authToken,
    branchId,
    data.requiredPointOfSale.name
  );

  if (!povExists) {
    await actions.registerPointOfSale(
      page,
      data.requiredPointOfSale.name,
      data.requiredPointOfSale.description
    );
    await page.reload();
    await page.waitForLoadState("networkidle");
    const povExistsAfter = await apiActions.verifyPointOfSaleAvailability(
      request,
      authToken,
      branchId,
      data.requiredPointOfSale.name
    );
    if (!povExistsAfter) {
      throw new Error(
        `No se pudo registrar el punto de venta "${data.requiredPointOfSale.name}".`
      );
    }
  }

  // --- SALES FLOW ---
  // Primera venta: PROFORMA
  const registeredClients = clientsToRegister.map((client) =>
    client.documentNumber.toString()
  );

  const client1 = utils.getRandomStringFromArray(registeredClients);
  const client2 = utils.getRandomStringFromArray(registeredClients);

  const product1 = utils.getRandomStringFromArray(registeredProductNames);
  const product2 = utils.getRandomStringFromArray(registeredProductNames);
  const product3 = utils.getRandomStringFromArray(registeredProductNames);

  // Venta 1: PROFORMA
  await actions.registerSale(
    page,
    "PROFORMA",
    data.requiredPointOfSale.name,
    "EFECTIVO",
    client1 !== undefined ? client1 : undefined, // <-- así
    [
      {
        name: product1,
        quantity: utils.generateRandomNumberInRange(1, 5),
        discount: utils.generateRandomNumberInRange(0, 3),
      },
      {
        name: product2,
        quantity: utils.generateRandomNumberInRange(1, 5),
        discount: utils.generateRandomNumberInRange(0, 3),
      },
    ],
    utils.generateRandomNumberInRange(0, 10),
    hasBilling
  );
  await page.reload();
  await page.waitForLoadState("networkidle");
  // Venta 2: NOTA DE VENTA o FACTURA
  await actions.registerSale(
    page,
    hasBilling ? "FACTURA" : "NOTA DE VENTA",
    data.requiredPointOfSale.name,
    "EFECTIVO",
    client2 ? client2 : undefined,
    [
      {
        name: product3,
        quantity: utils.generateRandomNumberInRange(1, 5),
        discount: utils.generateRandomNumberInRange(0, 3),
      },
      {
        name: product1,
        quantity: utils.generateRandomNumberInRange(1, 5),
        discount: utils.generateRandomNumberInRange(0, 3),
      },
    ],
    utils.generateRandomNumberInRange(0, 10),
    hasBilling
  );
  await page.reload();
  await page.waitForLoadState("networkidle");

  // Venta sin cliente
  await actions.registerSale(
    page,
    "PROFORMA",
    data.requiredPointOfSale.name,
    "EFECTIVO",
    undefined, // <-- así
    [
      {
        name: product1,
        quantity: utils.generateRandomNumberInRange(1, 5),
        discount: utils.generateRandomNumberInRange(0, 3),
      },
      {
        name: product2,
        quantity: utils.generateRandomNumberInRange(1, 5),
        discount: utils.generateRandomNumberInRange(0, 3),
      },
    ],
    utils.generateRandomNumberInRange(0, 10),
    hasBilling
  );
  await page.reload();
  await page.waitForLoadState("networkidle");
});

test("Ecommerce flow automation", async ({ page, request, context }) => {
  test.setTimeout(90000);

  // LOGIN API
  const authToken = await apiActions.loginApi(
    request,
    data.email,
    data.password
  );
  // Tiene Facturacion?
  const hasBilling = await apiActions.isBillingEnabled(request, authToken);
  if (!hasBilling) {
    console.log("El usuario no tiene facturación habilitada.");
  }
  // LOGIN UI
  await actions.login(page);

  // Selecciona siempre la sucursal "CASA MATRIZ"
  await actions.ensureMainBranchSelected(page);
  console.log("Sucursal 'CASA MATRIZ' seleccionada.");

  // --- OBTENER branchId DE CASA MATRIZ ---
  const branches = await apiActions.getAllBranches(request, authToken);
  const casaMatrizBranch = branches.find(
    (b: { name: string }) => b.name.toLowerCase().trim() === "casa matriz"
  );
  if (!casaMatrizBranch) {
    throw new Error('No se encontró la sucursal "CASA MATRIZ".');
  }
  const branchId = casaMatrizBranch.id;

  // --- UNIT MEASURES FLOW ---
  const missingUnits = await apiActions.verifyUnitMeasuresAvailability(
    request,
    authToken,
    data.requiredUnitMeasures
  );
  for (const unit of missingUnits) {
    await actions.registerUnitOfMeasure(page, unit, hasBilling);
    await page.reload();
    await page.waitForLoadState("networkidle");
    await actions.openMenuSection(data.menuSection.dashboard, page);
    await apiActions.verifyUnitMeasureAdded(request, authToken, unit);
  }

  // --- CATEGORIES FLOW ---
  const requiredCategoryLabels = Object.keys(data.requiredCategories);
  const missingCategories = await apiActions.verifyCategoriesAvailability(
    request,
    authToken,
    requiredCategoryLabels
  );
  for (const label of missingCategories) {
    const description = data.requiredCategories[label];
    await actions.registerCategory(page, label, description);
    await page.reload();
    await page.waitForLoadState("networkidle");
    await apiActions.verifyCategoryAdded(request, authToken, label);
  }

  // --- PRODUCTS FLOW ---
  const randomProducts = await apiActions.getRandomProducts(3);
  const registeredProductNames: string[] = [];
  const registeredProducts: Array<{ name: string; unitPrice: number }> = [];

  for (const product of randomProducts) {
    const coincidencias = await apiActions.searchProductsByName(
      request,
      authToken,
      branchId,
      product.nameProduct
    );
    const exists = coincidencias.some(
      (item: { nameProduct: string }) =>
        item.nameProduct.toLowerCase().trim() ===
        product.nameProduct.toLowerCase().trim()
    );

    registeredProductNames.push(product.nameProduct);
    registeredProducts.push({
      name: product.nameProduct,
      unitPrice: Number(product.unitPrice),
    });

    if (!exists) {
      await actions.registerProduct(
        page,
        hasBilling
          ? utils.getRandomStringFromArray(dinamicData.SIATCode)
          : undefined,
        product.nameProduct,
        product.unitOfMeasure,
        product.category,
        product.unitPrice.toString(),
        product.descriptionProduct,
        undefined,
        hasBilling
      );
      await page.reload();
      await page.waitForLoadState("networkidle");
    }
  }

  // --- PROVEEDORES FLOW ---
  const requiredSuppliers = [
    "ALIMENTOS TARUMA21",
    "DISTRIBUIDORA EL ROBLE21",
    "GRUPO SOL ANDINO21",
  ];
  const existingSuppliers = await apiActions.verifySuppliersAvailability(
    request,
    authToken
  );
  const suppliersToRegister = requiredSuppliers.filter(
    (supplierName) =>
      !existingSuppliers.some(
        (existing) =>
          existing.name.trim().toUpperCase() ===
          supplierName.trim().toUpperCase()
      )
  );
  for (const supplierName of suppliersToRegister) {
    await actions.registerSupplier(page, supplierName);
    console.log(`Proveedor registrado: ${supplierName}`);
    await page.reload();
    await page.waitForLoadState("networkidle");
  }

  // --- ALMACENES FLOW ---
  const requiredWarehouses = [
    { name: "ALMACÉN CENTRAL11", location: "Av. Mariscal Santa" },
    { name: "ALMACÉN SECUNDARIO11", location: "Calle Colón , Cochabamba" },
    { name: "ALMACÉN DE RESPALDO11", location: "Calle Ayacucho , La Paz" },
  ];
  const existingWarehouses = await apiActions.verifyWarehousesAvailability(
    request,
    authToken,
    branchId
  );
  const warehousesToRegister = requiredWarehouses.filter(
    (warehouse) =>
      !existingWarehouses.some(
        (existing) =>
          existing.name.trim().toUpperCase() ===
          warehouse.name.trim().toUpperCase()
      )
  );
  for (const { name, location } of warehousesToRegister) {
    await actions.registerStoreHouse(page, name, location);
    await page.reload();
    await page.waitForLoadState("networkidle");
  }

  // --- FLUJO DE PEDIDO INTEGRADO ---
  const warehouses = await apiActions.getStoreHousesNameAndID(
    request,
    authToken,
    branchId
  );
  const suppliers = await apiActions.getSupplierNamesAndIds(request, authToken);
  const products = await apiActions.getProductNamesAndIds(
    request,
    authToken,
    branchId
  );

  // Filtra almacén principal
  const filteredWarehouses = warehouses.filter((w) =>
    ["ALMACÉN CENTRAL11"].includes(w.name)
  );
  // Proveedor principal
  const selectedSupplier = suppliers.find(
    (s) => s.name.trim().toUpperCase() === "ALIMENTOS TARUMA21"
  );
  if (!selectedSupplier) {
    throw new Error('Proveedor "ALIMENTOS TARUMA21" no encontrado.');
  }
  // Filtra productos registrados
  const filteredProducts = products.filter((p) =>
    registeredProductNames.some(
      (regName) => regName.toLowerCase().trim() === p.name.toLowerCase().trim()
    )
  );
  if (filteredProducts.length !== registeredProductNames.length) {
    throw new Error("No se encontraron todos los productos registrados.");
  }

  // Construye el detalle del pedido
  const detail = filteredProducts.map((p, idx) => ({
    productId: p.id,
    storeHouseId: filteredWarehouses[idx % filteredWarehouses.length].id,
    quantity: (Math.floor(Math.random() * 101) + 100).toFixed(2),
    unitPriceBuy: registeredProducts[idx].unitPrice.toFixed(2),
    unitPriceSale: (registeredProducts[idx].unitPrice + 10).toFixed(2),
    discount: "0.00",
  }));

  // Construye el objeto del pedido
  const purchase = {
    supplierId: selectedSupplier.id,
    purchaseDate: new Date().toISOString(),
    paymentType: "COUNTED",
    withInvoice: false,
    detail,
    branchId,
  };

  // Realiza el POST para registrar el pedido
  await apiActions.registerPurchase(request, authToken, purchase);

  await page.reload();
  await page.waitForLoadState("networkidle");

  // COMPLETAR PEDIDO Y AÑADIR STOCK
  const productsToComplete = filteredProducts.map((p) => ({
    name: p.name,
    quantity: Number(detail.find((d) => d.productId === p.id)?.quantity) || 1,
    purchasePrice:
      Number(detail.find((d) => d.productId === p.id)?.unitPriceBuy) || 1,
  }));

  await actions.completeLastOrder(
    page,
    "ALIMENTOS TARUMA21",
    productsToComplete
  );

  // Validación de precios en el panel de productos
  for (const prod of filteredProducts) {
    const finalProductName = prod.name;
    const expectedPrice =
      detail.find((d) => d.productId === prod.id)?.unitPriceSale ?? "";

    await actions.openMenuSection(data.menuSection.product, page);
    await expect(page).toHaveURL(/.*\/dashboard\/product/);
    await page.locator("input[class='search']").fill(finalProductName);
    const rowLocator = page
      .locator("div[role='row']")
      .filter({ hasText: finalProductName });
    await expect(rowLocator).toBeVisible();
    await expect(rowLocator).toContainText(finalProductName);
    await expect(rowLocator).toContainText(expectedPrice);

    console.log(
      `Producto registrado: ${finalProductName} con precio de venta: ${expectedPrice}`
    );
  }

  // --- ECOMMERCE FLOW ---
  const ecommercePage = await context.newPage();
  await ecommercePage.goto(data.URLEcommerce);
  await expect(ecommercePage).toHaveURL(data.URLEcommerce);

  // Obtén los productos actualizados desde la API para usar los precios de venta correctos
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
      unitPrice: Number(p.unitPriceSale), // usa el precio actualizado
    }));

  // Buscar y añade al carrito todos los productos registrados
  for (const { name } of ecommerceProducts) {
    await ecommercePage
      .getByRole("searchbox", { name: "Buscar productos..." })
      .fill(name);
    await ecommercePage
      .getByRole("searchbox", { name: "Buscar productos..." })
      .press("Enter");
    console.log(`Buscando producto: ${name}`);
    await expect(
      ecommercePage.getByText(name.toUpperCase(), { exact: true })
    ).toBeVisible();
    console.log(`Producto "${name}" existente.`);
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

  let expectedTotal = 0;
  for (const { name, unitPrice } of ecommerceProducts) {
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
    console.log(
      `Producto: ${name}, Cantidad: ${randomQty}, Precio Unitario: ${unitPrice.toFixed(
        2
      )}, Subtotal: ${subtotal.toFixed(2)}`
    );
  }
  expectedTotal = +expectedTotal.toFixed(2);
  console.log(`Total esperado: ${expectedTotal.toFixed(2)}`);
  // Llenamos el formulario de compra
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

  console.log("TIPO DE DOCUMENTO:", documentType);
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
  console.log(
    "Compra registrada correctamente con los siguientes datos: Nombre: " +
      name +
      lastName +
      ", Email: " +
      email +
      ", Teléfono: " +
      phone +
      ", Documento: " +
      documentNumber +
      ", Tipo de Documento: " +
      documentType
  );
  const receiptNumber = utils.generateRandomNumber(14);
  await utils.safeFill(
    ecommercePage.locator("input[type='text']"),
    receiptNumber
  );
  await utils.safeClick(
    ecommercePage.getByRole("button", { name: "×" }).nth(1)
  );
  console.log(
    `Compra realizada con éxito. Número de recibo: ${receiptNumber}, Total esperado: ${expectedTotal.toFixed(
      2
    )}`
  );
  // -- Flujo para validar la compra en Inventario --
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
  console.log("Última venta registrada en ecommerce:", lastSaleEcommerce);
  console.log("Nombre del cliente:", name);
  console.log("Total esperado:", expectedTotal.toFixed(2));

  const normalizedName = name.trim().toUpperCase();
  const saleText = lastSaleEcommerce.toUpperCase();
  const totalMatch =
    saleText.includes(expectedTotal.toString()) ||
    saleText.includes(expectedTotal.toFixed(2));
  const nameMatch = saleText.includes(normalizedName);

  if (!nameMatch || !totalMatch) {
    throw new Error(
      `No se encontró la venta with nombre "${name}" y total "${expectedTotal.toFixed(
        2
      )}" en el panel de ventas de ecommerce.`
    );
  }
  const normalizedFullName = `${name.trim().toUpperCase()} ${lastName
    .trim()
    .toUpperCase()}`;
  const totalStr =
    expectedTotal % 1 === 0
      ? expectedTotal.toFixed(0)
      : expectedTotal.toString();

  // Expresión regular: número, espacios, nombre completo, espacios, total (puede tener uno o dos decimales)
  const rowPattern = new RegExp(
    `^\\d+\\s+${normalizedFullName}\\s+${totalStr}`,
    "i"
  );

  const lastSaleRow = page.getByRole("row", { name: rowPattern });
  await expect(
    lastSaleRow.getByRole("button", { name: /detalle/i })
  ).toBeVisible();
  await lastSaleRow.getByRole("button", { name: /detalle/i }).click();
  //Validamos los datos del cliente en ecommerce
  const expectedClientInfo =
    `Cliente: ${name.trim().toUpperCase()} ${lastName.trim().toUpperCase()}` +
    `Email: ${email}` +
    `Documento: ${documentNumber}` +
    `Tipo de documento: ${documentType}` +
    `Tipo de compra: Envío a domicilio` +
    `Contacto: ${phone}`;

  await expect(page.locator(".MuiDialogContent-root>div").nth(0)).toContainText(
    expectedClientInfo
  );
  // Validamos los productos en ecommerce
  const tbodyLocator = page.locator(".MuiDialogContent-root>div>table>tbody");
  for (const { name } of registeredProducts) {
    await expect(tbodyLocator).toContainText(name.toUpperCase());
    console.log(
      `Producto "${name.toUpperCase()}" encontrado en la venta de ecommerce.`
    );
  }
  // Validamos el total de la venta en ecommerce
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
  //Validar que la venta de ecommerce esté en el listado de ventas generales
  await actions.openMenuSection(data.menuSection.sale, page);
  await utils.safeClick(page.getByText("Lista de ventas"));

  await utils.safeFill(page.getByPlaceholder("Buscar por nombre"), name);

  const rowRegex = new RegExp(
    `${normalizedFullName}.*ECOMMERCE.*${totalStr}`,
    "i"
  );

  await expect(page.locator(".rdt_TableRow").first()).toContainText(rowRegex);
});

test("Pedidos", async ({ page, request, context }) => {
  test.setTimeout(30000);
  // LOGIN API
  const authToken = await apiActions.loginApi(
    request,
    data.email,
    data.password
  );
  // Tiene Facturacion?
  const hasBilling = await apiActions.isBillingEnabled(request, authToken);
  if (!hasBilling) {
    console.log("El usuario no tiene facturación habilitada.");
  }
  // LOGIN UI
  await actions.login(page);

  // Selecciona siempre la sucursal "CASA MATRIZ"
  await actions.ensureMainBranchSelected(page);
  console.log("Sucursal 'CASA MATRIZ' seleccionada.");

  // --- OBTENER branchId DE CASA MATRIZ ---
  const branches = await apiActions.getAllBranches(request, authToken);
  const casaMatrizBranch = branches.find(
    (b: { name: string }) => b.name.toLowerCase().trim() === "casa matriz"
  );
  if (!casaMatrizBranch) {
    throw new Error('No se encontró la sucursal "CASA MATRIZ".');
  }
  const branchId = casaMatrizBranch.id;

  const missingUnits = await apiActions.verifyUnitMeasuresAvailability(
    request,
    authToken,
    data.requiredUnitMeasures
  );
  // Registrar Proveedor
  const requiredSuppliers = [
    "ALIMENTOS TARUMA21",
    "DISTRIBUIDORA EL ROBLE21",
    "GRUPO SOL ANDINO21",
  ];

  const existingSuppliers = await apiActions.verifySuppliersAvailability(
    request,
    authToken
  );

  const suppliersToRegister = requiredSuppliers.filter(
    (supplierName) =>
      !existingSuppliers.some(
        (existing) =>
          existing.name.trim().toUpperCase() ===
          supplierName.trim().toUpperCase()
      )
  );

  for (const supplierName of suppliersToRegister) {
    await actions.registerSupplier(page, supplierName);
    console.log(`Proveedor registrado: ${supplierName}`);
    await page.reload();
    await page.waitForLoadState("networkidle");
  }

  // Registrar almacenes
  const requiredWarehouses = [
    {
      name: "ALMACÉN CENTRAL11",
      location: "Av. Mariscal Santa",
    },
    { name: "ALMACÉN SECUNDARIO11", location: "Calle Colón , Cochabamba" },
    { name: "ALMACÉN DE RESPALDO11", location: "Calle Ayacucho , La Paz" },
  ];
  const existingWarehouses = await apiActions.verifyWarehousesAvailability(
    request,
    authToken,
    branchId
  );
  const warehousesToRegister = requiredWarehouses.filter(
    (warehouse) =>
      !existingWarehouses.some(
        (existing) =>
          existing.name.trim().toUpperCase() ===
          warehouse.name.trim().toUpperCase()
      )
  );
  for (const { name, location } of warehousesToRegister) {
    await actions.registerStoreHouse(page, name, location);
    await page.reload();
    await page.waitForLoadState("networkidle");
  }

  // Registrar Pedido
  // Obtén todos los almacenes, proveedores y productos registrados
  const warehouses = await apiActions.getStoreHousesNameAndID(
    request,
    authToken,
    branchId
  );
  const suppliers = await apiActions.getSupplierNamesAndIds(request, authToken);
  const products = await apiActions.getProductNamesAndIds(
    request,
    authToken,
    branchId
  );

  // Filtra los 3 almacenes registrados anteriormente
  const requiredWarehouseNames = ["ALMACÉN CENTRAL11"];
  const filteredWarehouses = warehouses.filter((w) =>
    requiredWarehouseNames.includes(w.name)
  );

  // Obtén el proveedor "ALIMENTOS TARUMA21"
  const selectedSupplier = suppliers.find(
    (s) => s.name.trim().toUpperCase() === "ALIMENTOS TARUMA21"
  );
  if (!selectedSupplier) {
    throw new Error('Proveedor "ALIMENTOS TARUMA21" no encontrado.');
  }

  // Filtra los productos requeridos
  const requiredProductNames = ["VITAFIX D", "DERMACTIVE GEL"];
  const filteredProducts = products.filter((p) =>
    requiredProductNames.includes(p.name)
  );
  if (filteredProducts.length !== requiredProductNames.length) {
    throw new Error("No se encontraron todos los productos requeridos.");
  }

  // Muestra los datos filtrados
  console.log("Almacenes seleccionados:", filteredWarehouses);
  console.log("Proveedor seleccionado:", selectedSupplier);
  console.log("Productos seleccionados:", filteredProducts);

  // Construye el detalle del pedido
  const detail = filteredProducts.map((p, idx) => ({
    productId: p.id,
    storeHouseId: filteredWarehouses[idx % filteredWarehouses.length].id,
    quantity: (Math.floor(Math.random() * 101) + 100).toFixed(2),
    unitPriceBuy: (Math.floor(Math.random() * 91) + 10).toFixed(2),
    unitPriceSale: (Math.floor(Math.random() * 91) + 20).toFixed(2),
    discount: "0.00",
  }));
  console.log("Detalle del pedido:", detail);

  // Construye el objeto del pedido
  const purchase = {
    supplierId: selectedSupplier.id,
    purchaseDate: new Date().toISOString(),
    paymentType: "COUNTED",
    withInvoice: false,
    detail,
    branchId,
  };

  // Realiza el POST para registrar el pedido
  const response = await apiActions.registerPurchase(
    request,
    authToken,
    purchase
  );

  await page.reload();
  await page.waitForLoadState("networkidle");

  // Construye el array de productos para completar el pedido
  const productsToComplete = filteredProducts.map((p) => ({
    name: p.name,
    quantity: Number(detail.find((d) => d.productId === p.id)?.quantity) || 1,
    purchasePrice:
      Number(detail.find((d) => d.productId === p.id)?.unitPriceBuy) || 1,
  }));

  const totalCompra = productsToComplete.reduce(
    (acc: number, prod) => acc + prod.quantity * prod.purchasePrice,
    0
  );

  console.log("Total de la compra:", totalCompra.toFixed(2));

  // Llama a la función con el array correcto
  await actions.completeLastOrder(
    page,
    "ALIMENTOS TARUMA21",
    productsToComplete
  );
  for (const prod of filteredProducts) {
    const finalProductName = prod.name;
    const expectedPrice =
      detail.find((d) => d.productId === prod.id)?.unitPriceSale ?? "";

    await actions.openMenuSection(data.menuSection.product, page);
    await expect(page).toHaveURL(/.*\/dashboard\/product/);
    await page.locator("input[class='search']").fill(finalProductName);
    const rowLocator = page
      .locator("div[role='row']")
      .filter({ hasText: finalProductName });
    await expect(rowLocator).toBeVisible();
    await expect(rowLocator).toContainText(finalProductName);
    await expect(rowLocator).toContainText(expectedPrice);

    console.log(
      `Producto registrado: ${finalProductName} con precio de venta: ${expectedPrice}`
    );
  }
});
