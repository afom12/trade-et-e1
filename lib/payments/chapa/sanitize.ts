/**
 * Chapa rejects checkout customization text containing anything other than
 * letters, numbers, hyphens, underscores, spaces, and dots. Package names are
 * admin-editable (for example "Local Shop (B2C)"), so every value sent as a
 * customization field passes through here first.
 */
export function toChapaCustomizationText(value: string, maxLength: number, fallback: string): string {
  const cleaned = value
    .replace(/[^A-Za-z0-9 ._-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength)
    .trim();
  return cleaned || fallback;
}
