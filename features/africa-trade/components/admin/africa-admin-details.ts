/**
 * Admin form state for Africa Trade trade terms, and its conversion to/from
 * the admin API payload. Pure functions (no React) so they are unit-tested.
 *
 * Text conventions used by the admin form:
 *   - Price tiers, one per line:  "500-1999: 2.45"  or  "2000+: 2.10"
 *   - Certifications, one per line: "Name | Issuer | verified"
 *     (third part optional; only "verified" marks it VERIFIED)
 *   - Incoterms: comma or space separated codes, e.g. "FOB, CIF"
 */

export interface AfricaAdminDetails {
  currency: string;
  priceUnit: string;
  priceTiers: string;
  availability: string;
  leadTimeDays: string;
  supplyCapacity: string;
  packaging: string;
  hsCode: string;
  incoterms: string;
  loadingPort: string;
  /** "" = not stated, "yes", "no". */
  samplesAvailable: string;
  certifications: string;
  /** Extra gallery image URLs, one per line. */
  images: string;
}

export const EMPTY_AFRICA_ADMIN_DETAILS: AfricaAdminDetails = {
  currency: "",
  priceUnit: "",
  priceTiers: "",
  availability: "",
  leadTimeDays: "",
  supplyCapacity: "",
  packaging: "",
  hsCode: "",
  incoterms: "",
  loadingPort: "",
  samplesAvailable: "",
  certifications: "",
  images: "",
};

export interface ParsedTier {
  minQuantity: number;
  maxQuantity: number | null;
  price: string;
}

/** Parses tier lines; returns the tiers it could read and the line numbers it could not. */
export function parseTierLines(text: string): { tiers: ParsedTier[]; invalidLines: number[] } {
  const tiers: ParsedTier[] = [];
  const invalidLines: number[] = [];
  text.split(/\r?\n/).forEach((raw, index) => {
    const line = raw.trim();
    if (!line) return;
    const match = /^(\d+(?:\.\d+)?)\s*(?:-\s*(\d+(?:\.\d+)?)|\+)\s*:\s*(\d+(?:\.\d{1,2})?)$/.exec(line);
    if (!match) {
      invalidLines.push(index + 1);
      return;
    }
    const minQuantity = Number(match[1]);
    const maxQuantity = match[2] ? Number(match[2]) : null;
    if (minQuantity <= 0 || (maxQuantity != null && maxQuantity < minQuantity)) {
      invalidLines.push(index + 1);
      return;
    }
    tiers.push({ minQuantity, maxQuantity, price: match[3] });
  });
  return { tiers, invalidLines };
}

export function parseCertificationLines(text: string) {
  return text
    .split(/\r?\n/)
    .map((line) => line.split("|").map((part) => part.trim()))
    .filter(([name]) => Boolean(name))
    .map(([name, issuer, status]) => ({
      name,
      issuer: issuer || null,
      status: status?.toLowerCase() === "verified" ? ("VERIFIED" as const) : ("SELF_DECLARED" as const),
    }));
}

export function parseIncoterms(text: string): string[] {
  return [...new Set(text.toUpperCase().split(/[\s,;]+/).filter(Boolean))];
}

/** Admin API fields for the details. Empty inputs clear the field (null / []). */
export function africaAdminDetailsToPayload(details: AfricaAdminDetails) {
  const leadTime = Number.parseInt(details.leadTimeDays, 10);
  const { tiers } = parseTierLines(details.priceTiers);
  const certifications = parseCertificationLines(details.certifications);
  return {
    currency: details.currency || null,
    priceUnit: details.priceUnit.trim() || null,
    priceTiers: tiers.length ? tiers : null,
    availability: details.availability || null,
    leadTimeDays: Number.isFinite(leadTime) && leadTime > 0 ? leadTime : null,
    supplyCapacity: details.supplyCapacity.trim() || null,
    packaging: details.packaging.trim() || null,
    hsCode: details.hsCode.trim() || null,
    incoterms: parseIncoterms(details.incoterms),
    loadingPort: details.loadingPort.trim() || null,
    samplesAvailable: details.samplesAvailable === "yes" ? true : details.samplesAvailable === "no" ? false : null,
    certifications: certifications.length ? certifications : null,
    images: details.images
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean),
  };
}

function text(value: unknown): string {
  return typeof value === "string" ? value : typeof value === "number" ? String(value) : "";
}

/** Rebuilds the form state from an admin API product row. */
export function africaAdminDetailsFromProduct(product: Record<string, unknown>): AfricaAdminDetails {
  const tiers = Array.isArray(product.priceTiers) ? product.priceTiers : [];
  const certifications = Array.isArray(product.certifications) ? product.certifications : [];
  const images = Array.isArray(product.images) ? product.images : [];
  return {
    currency: text(product.currency),
    priceUnit: text(product.priceUnit),
    priceTiers: tiers
      .map((tier) => {
        const record = (tier ?? {}) as Record<string, unknown>;
        const range = record.maxQuantity == null ? `${text(record.minQuantity)}+` : `${text(record.minQuantity)}-${text(record.maxQuantity)}`;
        return `${range}: ${text(record.price)}`;
      })
      .join("\n"),
    availability: text(product.availability),
    leadTimeDays: text(product.leadTimeDays),
    supplyCapacity: text(product.supplyCapacity),
    packaging: text(product.packaging),
    hsCode: text(product.hsCode),
    incoterms: Array.isArray(product.incoterms) ? product.incoterms.join(", ") : "",
    loadingPort: text(product.loadingPort),
    samplesAvailable: product.samplesAvailable === true ? "yes" : product.samplesAvailable === false ? "no" : "",
    certifications: certifications
      .map((entry) => {
        const record = (entry ?? {}) as Record<string, unknown>;
        return [text(record.name), text(record.issuer), record.status === "VERIFIED" ? "verified" : ""]
          .filter((part, index) => index === 0 || part)
          .join(" | ");
      })
      .join("\n"),
    images: images.filter((image): image is string => typeof image === "string").join("\n"),
  };
}
