import * as actions from "../actions/action";
import * as apiActions from "../api/apiActions";
import data from "../../fixtures/miTienda/data.json";
import * as utils from "../utils";
import { expect } from "@playwright/test";

/*
  Selecciona la sucursal "CASA MATRIZ" en la interfaz y retorna su branchId.
  Si la sucursal no existe, lanza un error.
  Centraliza el flujo de selección y obtención del branchId para la sucursal principal.
 */
export async function ensureMainBranch(page, request, authToken) {
  await actions.ensureMainBranchSelected(page);

  const branches = await apiActions.getAllBranches(request, authToken);
  const casaMatrizBranch = branches.find(
    (b) =>
      b.name &&
      b.name.toLowerCase().replace(/\s+/g, " ").trim() === "casa matriz"
  );
  if (!casaMatrizBranch) {
    throw new Error('No se encontró la sucursal "CASA MATRIZ".');
  }
  console.log(
    "Sucursal seleccionada",
    casaMatrizBranch.name,
    "ID:",
    casaMatrizBranch.id
  );
  return casaMatrizBranch.id;
}

/**
 * Registra y verifica todas las unidades de medida que recibe en el arreglo.
 * Si la unidad ya existe, la omite.
 */
export async function ensureUnitMeasures(
  page,
  request,
  authToken,
  units,
  hasBilling
) {
  const missingUnits = await apiActions.verifyUnitMeasuresAvailability(
    request,
    authToken,
    units
  );
  for (const unit of missingUnits) {
    await actions.registerUnitOfMeasure(page, unit, hasBilling);
    await page.reload();
    await page.waitForLoadState("networkidle");
    await actions.openMenuSection(data.menuSection.dashboard, page);
    await apiActions.verifyUnitMeasureAdded(request, authToken, unit);
  }
  console.log("Unidades de medida registradas y verificadas:", units);
}
/**
 * Registra y verifica todas las categorías que recibe en el arreglo.
 * Si la categoría ya existe, la omite.
 */
export async function ensureCategories(page, request, authToken, categories) {
  const requiredCategoryLabels = Object.keys(categories);
  const missingCategories = await apiActions.verifyCategoriesAvailability(
    request,
    authToken,
    requiredCategoryLabels
  );
  for (const label of missingCategories) {
    const description = categories[label];
    await actions.registerCategory(page, label, description);
    await page.reload();
    await page.waitForLoadState("networkidle");
    await apiActions.verifyCategoryAdded(request, authToken, label);
  }
  console.log("Categorías registradas y verificadas:", requiredCategoryLabels);
}

/**
 * Registra y verifica todos los productos que recibe en el arreglo.
 * Si el producto ya existe, lo omite.
 * Retorna los nombres y precios de los productos registrados.
 */
interface ProductData {
  nameProduct: string;
  unitPrice: number | string;
  unitOfMeasure: string;
  category: string[];
  descriptionProduct: string;
}

export async function ensureProducts(
  page: any,
  request: any,
  authToken: string,
  branchId: string,
  products: ProductData[],
  hasBilling: boolean,
  siatCodes: string[]
) {
  const registeredProductNames: string[] = [];
  const registeredProducts: Array<{ name: string; unitPrice: number }> = [];

  for (const product of products) {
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
        hasBilling ? utils.getRandomStringFromArray(siatCodes) : undefined,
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
  console.log("Productos registrados y verificados:", registeredProductNames);
  return { registeredProductNames, registeredProducts };
}

/**
 * Registra y verifica todos los proveedores que recibe en el arreglo.
 * Si el proveedor ya existe, lo omite.
 */
export async function ensureSuppliers(page, request, authToken, suppliers) {
  const existingSuppliers = await apiActions.verifySuppliersAvailability(
    request,
    authToken
  );
  const suppliersToRegister = suppliers.filter(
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
  console.log("Proveedores registrados y verificados:", suppliers);
}

/**
 * Registra y verifica todos los almacenes que recibe en el arreglo.
 * Si el almacén ya existe, lo omite.
 */
export async function ensureWarehouses(
  page,
  request,
  authToken,
  branchId,
  warehouses
) {
  const existingWarehouses = await apiActions.verifyWarehousesAvailability(
    request,
    authToken,
    branchId
  );
  const warehousesToRegister = warehouses.filter(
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
  console.log(
    "Almacenes registrados y verificados:",
    warehouses.map((w) => w.name)
  );
}

/**
 * Ejecuta el flujo integrado de registro y procesamiento de pedidos.
 * - Obtiene y filtra almacenes, proveedores y productos.
 * - Registra el pedido con los productos y almacenes seleccionados.
 * - Completa el pedido y actualiza el stock.
 * - Valida que los productos tengan el precio de venta esperado en el panel de productos.
 */
export async function ensureOrderFlow(
  page,
  request,
  authToken,
  branchId,
  registeredProductNames,
  registeredProducts,
  supplierName,
  warehouseNames,
  menuSectionProduct
) {
  // Obtiene almacenes, proveedores y productos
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

  // Filtra almacenes principales
  const filteredWarehouses = warehouses.filter((w) =>
    warehouseNames.includes(w.name)
  );
  // Proveedor principal
  const selectedSupplier = suppliers.find(
    (s) => s.name.trim().toUpperCase() === supplierName.trim().toUpperCase()
  );
  if (!selectedSupplier) {
    throw new Error(`Proveedor "${supplierName}" no encontrado.`);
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

  // Completa el pedido y añade stock
  const productsToComplete = filteredProducts.map((p) => ({
    name: p.name,
    quantity: Number(detail.find((d) => d.productId === p.id)?.quantity) || 1,
    purchasePrice:
      Number(detail.find((d) => d.productId === p.id)?.unitPriceBuy) || 1,
  }));

  await actions.completeLastOrder(page, supplierName, productsToComplete);

  // Validación de precios en el panel de productos
  for (const prod of filteredProducts) {
    const finalProductName = prod.name;
    const expectedPrice =
      detail.find((d) => d.productId === prod.id)?.unitPriceSale ?? "";

    await actions.openMenuSection(menuSectionProduct, page);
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
}

/**
 * Registra y verifica todos los clientes que recibe en el arreglo.
 * Si el cliente ya existe, lo omite.
 */
export async function ensureClients(page, request, authToken, clients) {
  const existingClients = await apiActions.verifyClientsAvailability(
    request,
    authToken
  );
  const clientsToRegister = clients.filter(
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
    await apiActions.verifyClientAdded(
      request,
      authToken,
      String(client.documentNumber)
    );
  }
  console.log(
    "Clientes registrados y verificados:",
    clients.map((c) => c.name)
  );
}

/**
 * Registra y verifica el punto de venta en la sucursal "CASA MATRIZ".
 * Si el punto de venta ya existe, lo omite.
 */
export async function ensurePointOfSale(
  page,
  request,
  authToken,
  branchId,
  pointOfSale
) {
  const povExists = await apiActions.verifyPointOfSaleAvailability(
    request,
    authToken,
    branchId,
    pointOfSale.name
  );

  if (!povExists) {
    await actions.registerPointOfSale(
      page,
      pointOfSale.name,
      pointOfSale.description
    );
    await page.reload();
    await page.waitForLoadState("networkidle");
    const povExistsAfter = await apiActions.verifyPointOfSaleAvailability(
      request,
      authToken,
      branchId,
      pointOfSale.name
    );
    if (!povExistsAfter) {
      throw new Error(
        `No se pudo registrar el punto de venta "${pointOfSale.name}".`
      );
    }
  }
  console.log(`Punto de venta registrado y verificado: "${pointOfSale.name}" `);
}
