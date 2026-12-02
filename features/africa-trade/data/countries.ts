import { ALL_AFRICAN_COUNTRIES, type AfricanCountry } from "@/features/marketplaces/data/african-countries";

export type { AfricanCountry };
export { ALL_AFRICAN_COUNTRIES };

const byCode = new Map(ALL_AFRICAN_COUNTRIES.map((country) => [country.code, country]));
const byName = new Map(ALL_AFRICAN_COUNTRIES.map((country) => [country.name.toLowerCase(), country]));

let regionNames: Intl.DisplayNames | null = null;
function displayRegion(code: string): string | null {
  try {
    regionNames ??= new Intl.DisplayNames(["en"], { type: "region" });
    return regionNames.of(code.toUpperCase()) ?? null;
  } catch {
    return null;
  }
}

/** Lower-case alpha-2 code when `value` is a known African country code or name. */
export function resolveAfricanCountryCode(value: string | null | undefined): string | null {
  if (!value) return null;
  const normalized = value.trim().toLowerCase();
  if (byCode.has(normalized)) return normalized;
  return byName.get(normalized)?.code ?? null;
}

export function isAfricanCountryCode(code: string | null | undefined): boolean {
  return Boolean(code && byCode.has(code.trim().toLowerCase()));
}

/** Human-readable name for any ISO alpha-2 code (African or not); the raw code when unknown. */
export function countryName(code: string | null | undefined): string {
  if (!code) return "";
  const normalized = code.trim().toLowerCase();
  return byCode.get(normalized)?.name ?? displayRegion(normalized) ?? normalized.toUpperCase();
}
