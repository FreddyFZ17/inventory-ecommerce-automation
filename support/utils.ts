import { Locator } from "@playwright/test";

// Hace click seguro esperando que el elemento esté visible y habilitado
export async function safeClick(locator: Locator, timeout = 10000) {
  await locator.waitFor({ state: "visible", timeout });
  await locator.waitFor({ state: "attached", timeout });
  await locator.click();
}

// Rellena seguro esperando que el input esté visible y habilitado
export async function safeFill(
  locator: Locator,
  value: string,
  timeout = 10000
) {
  await locator.waitFor({ state: "visible", timeout });
  await locator.waitFor({ state: "attached", timeout });
  await locator.fill(value);
}

// Escribe seguro esperando que el input esté visible y habilitado
export async function safeType(
  locator: Locator,
  value: string,
  timeout = 10000
) {
  await locator.waitFor({ state: "visible", timeout });
  await locator.waitFor({ state: "attached", timeout });
  await locator.type(value);
}

//
export function generateRandomNumber(length: number): string {
  if (length <= 0) {
    throw new Error("La cantidad de caracteres tiene que ser mayor a 0.");
  }
  let result = "";
  const characters = "0123456789";
  if (length > 1) {
    result += characters.charAt(Math.floor(Math.random() * 9) + 1);
  } else {
    result += characters.charAt(Math.floor(Math.random() * 10));
  }
  for (let i = 1; i < length; i++) {
    result += characters.charAt(Math.floor(Math.random() * 10));
  }
  return result;
}

//
export function generateRandomNumberInRange(min: number, max: number): number {
  if (min > max) {
    throw new Error("El valor mínimo no puede ser mayor que el valor máximo.");
  }
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

//
export function generateRandomString(
  minLength: number,
  maxLength?: number
): string {
  if (minLength <= 0) {
    throw new Error("La longitud mínima debe ser mayor a 0.");
  }
  let finalLength = minLength;
  if (maxLength !== undefined) {
    if (maxLength < minLength) {
      throw new Error("La longitud máxima debe ser mayor o igual a la mínima.");
    }
    finalLength =
      Math.floor(Math.random() * (maxLength - minLength + 1)) + minLength;
  }
  const characters =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()_+-=[]{}|;:,.<>?";
  const charactersLength = characters.length;
  let result = "";
  for (let i = 0; i < finalLength; i++) {
    result += characters.charAt(Math.floor(Math.random() * charactersLength));
  }
  return result;
}

//
export function getRandomStringFromArray(options: string[]): string {
  if (!options || options.length === 0) {
    throw new Error("El arreglo debe tener al menos un elemento.");
  }
  const index = Math.floor(Math.random() * options.length);
  return options[index];
}

//
export function getRandomLabelWithDescription(
  categoryMap: Record<string, string>
): { label: string; description: string } {
  const labels = Object.keys(categoryMap);
  const randomIndex = Math.floor(Math.random() * labels.length);
  const label = labels[randomIndex];
  const description = categoryMap[label];

  return { label, description };
}

//
export function getRandomEntryWithAliases<T extends object>(
  array: T[],
  aliasMap: Partial<Record<keyof T, string>>
): Record<string, any> {
  const randomIndex = Math.floor(Math.random() * array.length);
  const entry = array[randomIndex];
  const aliasedResult: Record<string, any> = {};
  for (const key in aliasMap) {
    const alias = aliasMap[key];
    if (alias && key in entry) {
      aliasedResult[alias] = entry[key];
    }
  }
  return aliasedResult;
}
