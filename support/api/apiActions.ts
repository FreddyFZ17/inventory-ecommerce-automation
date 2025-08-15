import { APIRequestContext } from "@playwright/test";
import dinamicData from "../../fixtures/miTienda/dinamicData.json";

// Login API: retorna el accessToken o lanza error si falla
export async function loginApi(
  request: APIRequestContext,
  username: string,
  password: string
): Promise<string> {
  const response = await request.post("http://localhost:8001/api/v1/auth", {
    data: { username, password },
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
  });
  if (!response.ok()) {
    throw new Error(
      `Login API fallido: ${response.status()} ${response.statusText()}`
    );
  }
  const { accessToken } = await response.json();
  if (!accessToken) {
    throw new Error("No se encontró accessToken en la respuesta de login.");
  }
  return accessToken;
}

// Verifica si la facturación está habilitada para el usuario autenticado
export async function isBillingEnabled(
  request: APIRequestContext,
  token: string
): Promise<boolean> {
  try {
    const response = await request.get("http://localhost:8001/api/v1/auth/me", {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok()) {
      return false;
    }
    const { subscription } = await response.json();
    return !!subscription?.withBilling;
  } catch (error) {
    return false;
  }
}

// Verifica clientes existentes via API
export async function verifyClientsAvailability(
  request: APIRequestContext,
  token: string
): Promise<{ name: string; documentNumber: string }[]> {
  try {
    const response = await request.get(
      "http://localhost:8001/api/v1/client?pageNumber=1&pageSize=100&sortField=created_at&sortOrder=DESC&search=",
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    if (!response.ok()) {
      return [];
    }
    const clients = await response.json();
    return clients.items || [];
  } catch (error) {
    return [];
  }
}

// Obtiene clientes aleatorios del dinamicData
export async function getRandomClients(count = 3): Promise<
  {
    name: string;
    documentType: string;
    documentNumber: number;
    complement: string;
    contact: number;
    email: string;
  }[]
> {
  const allNames = dinamicData.name;
  const allLastNames = dinamicData.lastName;
  const allDocumentTypes = dinamicData.documentType;
  const allEmails = dinamicData.email;
  const allComplements = dinamicData.departamentComplement;

  const randomClients: {
    name: string;
    documentType: string;
    documentNumber: number;
    complement: string;
    contact: number;
    email: string;
  }[] = [];

  for (let i = 0; i < count; i++) {
    const randomClient = {
      name: `${allNames[Math.floor(Math.random() * allNames.length)]} ${
        allLastNames[Math.floor(Math.random() * allLastNames.length)]
      }`,
      documentType:
        allDocumentTypes[Math.floor(Math.random() * allDocumentTypes.length)],
      documentNumber:
        Math.floor(Math.random() * 90000000000000) + 10000000000000, // Número de documento único
      complement:
        allComplements[Math.floor(Math.random() * allComplements.length)],
      contact: Math.floor(Math.random() * 20000000) + 60000000, // Número de contacto
      email: allEmails[Math.floor(Math.random() * allEmails.length)],
    };
    randomClients.push(randomClient);
  }

  return randomClients;
}

// Verifica si un cliente específico fue agregado exitosamente usando búsqueda por número de documento
export async function verifyClientAdded(
  request: APIRequestContext,
  token: string,
  documentNumber: string
): Promise<boolean> {
  try {
    // Buscar por número de documento
    const searchParam = encodeURIComponent(documentNumber);
    const response = await request.get(
      `http://localhost:8001/api/v1/client?pageNumber=1&pageSize=10&sortField=created_at&sortOrder=DESC&search=${searchParam}`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    if (!response.ok()) {
      return true; // Si no puede verificar, asume que no existe
    }
    const clients = await response.json();
    // Buscar por documento exacto en content
    const found = clients.content?.some(
      (c) => String(c.documentNumber) === String(documentNumber)
    );
    return !found; // true si NO se encuentra (fallo), false si se encuentra (éxito)
  } catch (error) {
    return true;
  }
}

// Verifica si todas las unidades de medida esperadas existen y están activas
export async function verifyUnitMeasuresAvailability(
  request: APIRequestContext,
  token: string | null,
  expectedUnitNames: string[]
): Promise<string[]> {
  const notFoundOrInvalidUnits: string[] = [];
  try {
    const response = await request.get(
      "http://localhost:8001/api/v1/unitOfMeasure/list",
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    if (!response.ok()) {
      return expectedUnitNames;
    }
    const unitMeasures: { name: string; status: boolean }[] =
      await response.json();
    const validNames = new Set(
      unitMeasures
        .filter((u) => u.status && typeof u.name === "string")
        .map((u) => u.name)
    );
    return expectedUnitNames.filter((name) => !validNames.has(name));
  } catch (error) {
    return expectedUnitNames;
  }
}

// Verifica si una unidad de medida se encuentra en la lista de unidades de medida
export async function verifyUnitMeasureAdded(
  request: APIRequestContext,
  token: string,
  unitName: string
): Promise<boolean> {
  try {
    const response = await request.get(
      "http://localhost:8001/api/v1/unitOfMeasure/list",
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    if (!response.ok()) {
      return true;
    }
    const unitMeasures = await response.json();
    const found = unitMeasures.some(
      (u) => u.status && typeof u.name === "string" && u.name === unitName
    );
    return !found;
  } catch (error) {
    return true;
  }
}

export async function verifyCategoryAdded(
  request: APIRequestContext,
  token: string,
  label: string
): Promise<boolean> {
  try {
    const response = await request.get(
      "http://localhost:8001/api/v1/category/list",
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    if (!response.ok()) {
      return true;
    }
    const categories = await response.json();
    const found = categories.some(
      (c) => c.status && typeof c.name === "string" && c.name === label
    );
    return !found;
  } catch (error) {
    return true;
  }
}

export async function verifyCategoriesAvailability(
  request: APIRequestContext,
  token: string,
  expectedLabels: string[]
) {
  try {
    const response = await request.get(
      "http://localhost:8001/api/v1/category/list",
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    if (!response.ok()) {
      return expectedLabels;
    }
    const categories = await response.json();
    const validNames = new Set(
      categories
        .filter((c) => c.status && typeof c.name === "string")
        .map((c) => c.name)
    );
    return expectedLabels.filter((label) => !validNames.has(label));
  } catch (error) {
    return expectedLabels;
  }
}

export async function verifyProductsAvailability(
  request: APIRequestContext,
  token: string,
  branchId: string
) {
  try {
    const response = await request.get(
      `http://localhost:8001/api/v1/product?pageNumber=1&pageSize=100&sortOrder=DESC&branchId=${branchId}&search=`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    if (!response.ok()) {
      return [];
    }
    const products = await response.json();
    return products.items || products.content || [];
  } catch (error) {
    return [];
  }
}

export async function getRandomProducts(count = 5) {
  const allProducts = dinamicData.pharmacyProduct;
  const shuffled = allProducts.sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
}

export async function getProductNamesAndIds(
  request: APIRequestContext,
  token: string,
  branchId: string
): Promise<Array<{ id: string; name: string; unitPriceSale: number }>> {
  const response = await request.get(
    `http://localhost:8001/api/v1/product?pageNumber=1&pageSize=100&sortOrder=DESC&branchId=${branchId}&search=`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  if (!response.ok()) return [];
  const data = await response.json();
  const products = data.items || data.content || [];
  return products.map((p: any) => ({
    id: p.id,
    name: p.nameProduct,
    unitPriceSale: Number(p.unitPriceSale),
  }));
}

// Obtiene el branchId actual del usuario autenticado
export async function getCurrentBranchId(
  request: APIRequestContext,
  token: string
): Promise<string> {
  const response = await request.get(
    "http://localhost:8001/api/v1/branch/list",
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    }
  );

  const branches = await response.json();
  return branches[0].id;
}

export async function verifyPointOfSaleAvailability(
  request: APIRequestContext,
  token: string,
  branchId: string,
  povName: string
): Promise<boolean> {
  const response = await request.get(
    `http://localhost:8001/api/v1/pointOfSale/list/${branchId}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    }
  );

  if (!response.ok()) return false;

  const pointOfSales = await response.json();
  const povs = Array.isArray(pointOfSales)
    ? pointOfSales
    : pointOfSales.items || pointOfSales.content || [];

  return povs.some(
    (pov) => pov.name.toLowerCase().trim() === povName.toLowerCase().trim()
  );
}

export async function branchExists(
  request: APIRequestContext,
  token: string,
  branchName: string
): Promise<boolean> {
  const response = await request.get(
    "http://localhost:8001/api/v1/branch/list",
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    }
  );
  if (!response.ok()) return false;
  const data = await response.json();
  console.log("Respuesta de branchExists:", data);
  const branches = Array.isArray(data)
    ? data
    : data.items || data.content || [];
  console.log(
    "Nombres de sucursales encontrados:",
    branches.map((b) => b.name)
  );
  return branches.some(
    (b: { name: string }) =>
      b.name.toLowerCase().trim() === branchName.toLowerCase().trim()
  );
}

export async function getBranchByName(
  request: APIRequestContext,
  token: string,
  branchName: string
): Promise<any | null> {
  const response = await request.get(
    "http://localhost:8001/api/v1/branch/list",
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    }
  );
  if (!response.ok()) return null;
  const data = await response.json();
  const branches = data.items || data.content || [];
  return (
    branches.find(
      (b: { name: string }) =>
        b.name.toLowerCase().trim() === branchName.toLowerCase().trim()
    ) || null
  );
}

export async function getAllBranches(
  request: APIRequestContext,
  token: string
): Promise<any[]> {
  const response = await request.get(
    "http://localhost:8001/api/v1/branch/list",
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    }
  );
  if (!response.ok()) return [];
  const data = await response.json();
  return Array.isArray(data) ? data : data.items || data.content || [];
}

export async function getBranchNamesAndIds(
  request: APIRequestContext,
  token: string
): Promise<Array<{ id: string; name: string }>> {
  const response = await request.get(
    "http://localhost:8001/api/v1/branch/list",
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    }
  );
  if (!response.ok()) return [];
  const data = await response.json();
  const branches = Array.isArray(data)
    ? data
    : data.items || data.content || [];
  return branches.map((b: any) => ({
    id: b.id,
    name: b.name,
  }));
}
export async function getStoreHousesNameAndID(
  request: APIRequestContext,
  token: string,
  branchId: string
): Promise<Array<{ id: string; name: string }>> {
  const response = await request.get(
    `http://localhost:8001/api/v1/storeHouse/list/${branchId}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    }
  );
  if (!response.ok()) return [];
  const data = await response.json();
  const warehouses = Array.isArray(data)
    ? data
    : data.items || data.content || [];
  return warehouses.map((w: any) => ({
    id: w.id,
    name: w.name,
  }));
}

export async function searchProductsByName(
  request: APIRequestContext,
  token: string,
  branchId: string,
  productName: string
): Promise<any[]> {
  const response = await request.get(
    `http://localhost:8001/api/v1/product?pageNumber=1&pageSize=50&sortOrder=DESC&branchId=${branchId}&search=${encodeURIComponent(
      productName
    )}`,
    {
      headers: {
        accept: "application/json",
        authorization: `Bearer ${token}`,
      },
    }
  );
  if (!response.ok()) return [];
  const data = await response.json();
  return Array.isArray(data.content) ? data.content : [];
}

export async function verifyRespimaxAvailability(
  request: APIRequestContext,
  token: string,
  branchId: string
): Promise<boolean> {
  try {
    const response = await request.get(
      `http://localhost:8001/api/v1/product?pageNumber=1&pageSize=50&sortOrder=DESC&branchId=${branchId}&search=respimax`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    if (!response.ok()) {
      return false;
    }
    const products = await response.json();
    const exists = products.content?.some(
      (item: { nameProduct: string }) =>
        item.nameProduct.toLowerCase().trim() ===
        "respimax jarabe".toLowerCase().trim()
    );
    return !!exists;
  } catch (error) {
    return false;
  }
}

export async function getSupplierNamesAndIds(
  request: APIRequestContext,
  token: string
): Promise<Array<{ id: string; name: string }>> {
  const response = await request.get("http://localhost:8001/api/v1/supplier", {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok()) return [];
  const data = await response.json();
  const suppliers = data.items || data.content || data || [];
  return suppliers.map((s: any) => ({
    id: s.id,
    name: s.name,
  }));
}

export async function verifySuppliersAvailability(
  request: APIRequestContext,
  token: string
): Promise<{ name: string; nit: string }[]> {
  try {
    const response = await request.get(
      "http://localhost:8001/api/v1/supplier",
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    if (!response.ok()) {
      return [];
    }
    const suppliers = await response.json();
    return suppliers.items || suppliers.content || suppliers || [];
  } catch (error) {
    return [];
  }
}

export async function verifyWarehousesAvailability(
  request: APIRequestContext,
  token: string,
  branchId: string
): Promise<{ name: string; location: string }[]> {
  const response = await request.get(
    `http://localhost:8001/api/v1/storeHouse/list/${branchId}`,
    {
      headers: {
        accept: "application/json",
        authorization: `Bearer ${token}`,
      },
    }
  );
  if (!response.ok()) return [];
  const warehouses = await response.json();
  // Ajusta según la estructura real de la respuesta
  return warehouses.items || warehouses.content || warehouses || [];
}

export async function registerPurchase(
  request: APIRequestContext,
  token: string,
  purchase: {
    supplierId: string;
    purchaseDate: string;
    paymentType: string;
    withInvoice: boolean;
    detail: Array<{
      productId: string;
      storeHouseId: string;
      quantity: string;
      unitPriceBuy: string;
      unitPriceSale: string;
      discount: string;
    }>;
    branchId: string;
  }
): Promise<any> {
  const response = await request.post("http://localhost:8001/api/v1/purchase", {
    headers: {
      accept: "application/json",
      "content-type": "application/json",
      authorization: `Bearer ${token}`,
    },
    data: purchase,
  });
  return await response.json();
}

export async function getProductByName(
  request: APIRequestContext,
  authToken: string,
  productName: string,
  branchId: string
) {
  const response = await request.get(
    `http://localhost:8001/api/v1/product?pageNumber=1&pageSize=50&sortOrder=DESC&branchId=${branchId}&search=${encodeURIComponent(
      productName
    )}`,
    {
      headers: { Authorization: `Bearer ${authToken}` },
    }
  );
  if (!response.ok()) return null;
  const data = await response.json();
  const products = data.items || data.content || [];
  // Busca el producto por nombre exacto
  return (
    products.find(
      (p: any) =>
        (p.nameProduct || p.name).toLowerCase().trim() ===
        productName.toLowerCase().trim()
    ) || null
  );
}
