import { test, expect } from "@playwright/test";
import data from "../../../fixtures/miTienda/data.json";
import dinamicData from "../../../fixtures/miTienda/dinamicData.json";
import * as utils from "../../../support/utils";
import * as actions from "../../../support/actions/action";
import * as apiActions from "../../../support/api/apiActions";
import * as salesFlow from "../../../support/salesFlowBusiness/salesFowBusiness";
import * as salesFlowEcommerce from "../../../support/salesFlowEcommerceBusiness/salesFlowEcommerceBusiness";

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
  test.setTimeout(300000);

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
  const branchId = await salesFlow.ensureMainBranch(page, request, authToken);
  // --- UNIT MEASURES FLOW ---
  const unitsMeasure = data.requiredUnitMeasures;
  await salesFlow.ensureUnitMeasures(
    page,
    request,
    authToken,
    unitsMeasure,
    hasBilling
  );

  // --- CATEGORIES FLOW ---
  const categories = data.requiredCategories;
  await salesFlow.ensureCategories(page, request, authToken, categories);

  // --- PRODUCTS FLOW ---
  const randomProducts = await apiActions.getRandomProducts(3);
  const { registeredProductNames, registeredProducts } =
    await salesFlow.ensureProducts(
      page,
      request,
      authToken,
      branchId,
      randomProducts,
      hasBilling,
      dinamicData.SIATCode
    );

  // --- PROVEEDORES FLOW ---
  const supplier = data.requiredSuppliers;
  await salesFlow.ensureSuppliers(page, request, authToken, supplier);

  // --- ALMACENES FLOW ---
  const warehouse = data.requiredStoreHouse;
  await salesFlow.ensureWarehouses(
    page,
    request,
    authToken,
    branchId,
    warehouse
  );
  // --- FLUJO DE PEDIDO INTEGRADO ---
  const randomSupplierName = utils.getRandomStringFromArray(
    data.requiredSuppliers
  );
  const randomWarehouseName = utils.getRandomEntryWithAliases(
    data.requiredStoreHouse,
    { name: "name" }
  ).name;
  await salesFlow.ensureOrderFlow(
    page,
    request,
    authToken,
    branchId,
    registeredProductNames,
    registeredProducts,
    randomSupplierName,
    randomWarehouseName,
    data.menuSection.product
  );
  // --- ECOMMERCE FLOW ---
  await salesFlowEcommerce.ensureEcommerceFlow(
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
  );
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
