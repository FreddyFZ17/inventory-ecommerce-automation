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

export async function verifyProductsAvailability(request, token) {
  try {
    const response = await request.get(
      "http://localhost:8001/api/v1/product?pageNumber=1&pageSize=100&sortOrder=DESC&branchId=778e48dd-e67d-4530-8efc-573d273357b3&search=",
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    if (!response.ok()) {
      return [];
    }
    const products = await response.json();
    return products.items || [];
  } catch (error) {
    return [];
  }
}

export async function getRandomProducts(count = 5) {
  const allProducts = dinamicData.pharmacyProduct;
  const shuffled = allProducts.sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
}

// Verifica puntos de venta existentes via API
export async function verifyPointOfSaleAvailability(
  request: APIRequestContext,
  token: string
): Promise<{ name: string; description: string }[]> {
  try {
    const response = await request.get(
      "http://localhost:8001/api/v1/pointOfSale/list/2ddc962a-52e8-4db8-8407-509a2acb54cf",
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    if (!response.ok()) {
      return [];
    }
    const pointOfSales = await response.json();
    return pointOfSales || [];
  } catch (error) {
    return [];
  }
}

// Verifica si un punto de venta específico fue agregado exitosamente
export async function verifyPointOfSaleAdded(
  request: APIRequestContext,
  token: string,
  pointOfSaleName: string
): Promise<boolean> {
  try {
    const response = await request.get(
      "http://localhost:8001/api/v1/pointOfSale/list/2ddc962a-52e8-4db8-8407-509a2acb54cf",
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    if (!response.ok()) {
      return true; // Si no puede verificar, asume que no existe
    }
    const pointOfSales = await response.json();
    const found = pointOfSales.some((pos) => pos.name === pointOfSaleName);
    return !found; // true si NO se encuentra (fallo), false si se encuentra (éxito)
  } catch (error) {
    return true;
  }
}
