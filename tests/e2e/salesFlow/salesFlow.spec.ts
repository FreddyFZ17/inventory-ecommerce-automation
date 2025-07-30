import { test, expect } from "@playwright/test";
import data from "../../../fixtures/miTienda/data.json";
import dinamicData from "../../../fixtures/miTienda/dinamicData.json";
import * as utils from "../../../support/utils";
import * as actions from "../../../support/actions/action"; // Para funciones de UI
import * as apiActions from "../../../support/api/apiActions"; // Nuevo: Para funciones de API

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
