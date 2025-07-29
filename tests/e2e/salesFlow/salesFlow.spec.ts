import { test, expect } from "@playwright/test";
import data from "../../../fixtures/miTienda/data.json";
import dinamicData from "../../../fixtures/miTienda/dinamicData.json";
import * as utils from "../../../support/utils";
import * as actions from "../../../support/actions/action"; // Para funciones de UI
import * as apiActions from "../../../support/api/apiActions"; // Nuevo: Para funciones de API

test("Sales Flow Automation", async ({ page, request }) => {
  test.setTimeout(150000); // 5 minutos para este test específico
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
  // --- PRODUCTS FLOW ---
  const existingProducts = await apiActions.verifyProductsAvailability(
    request,
    authToken
  );
  const randomProducts = await apiActions.getRandomProducts(3);

  // Filtrar productos que no existen
  const productsToRegister = randomProducts.filter(
    (product) =>
      !existingProducts.some(
        (existing) => existing.name === product.nameProduct
      )
  );

  for (const product of productsToRegister) {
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
      undefined, //imagen sin definir
      hasBilling
    );
    await page.reload();
    await page.waitForLoadState("networkidle");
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
    await page.waitForTimeout(3000);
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
  }

  // --- SALES FLOW ---
  // Primera venta: PROFORMA
  await actions.registerSale(
    page,
    "PROFORMA",
    data.requiredPointOfSale.name,
    undefined, // No necesita método de pago por ser PROFORMA
    existingClients[0] ? parseInt(existingClients[0].documentNumber) : false, // Convertir a número
    [
      {
        name: existingProducts[0]?.name || "DIGESTAL RAPID",
        quantity: 2,
        discount: 5.0,
      },
      {
        name: existingProducts[1]?.name || "DERMACTIVE GEL",
        quantity: 1,
        discount: 0.0,
      },
    ],
    10.0,
    hasBilling
  );
  await page.reload();
  await page.waitForLoadState("networkidle");

  // Segunda venta: FACTURA o NOTA DE VENTA según hasBilling
  await actions.registerSale(
    page,
    hasBilling ? "FACTURA" : "NOTA DE VENTA",
    data.requiredPointOfSale.name,
    "EFECTIVO",
    existingClients[1] ? parseInt(existingClients[1].documentNumber) : false, // Convertir a número
    [
      {
        name: existingProducts[2]?.name || "DIGESTAL RAPID",
        quantity: 3,
        discount: 2.0,
      },
      {
        name: existingProducts[3]?.name || "DERMACTIVE GEL",
        quantity: 2,
        discount: 1.0,
      },
    ],
    5.0,
    hasBilling
  );
  await page.reload();
  await page.waitForLoadState("networkidle");
});
