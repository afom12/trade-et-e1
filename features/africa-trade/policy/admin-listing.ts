import { z } from "zod";
import { INCOTERMS } from "@/lib/validation/lead";
import { resolveAfricanCountryCode } from "../data/countries";
import { AFRICA_TRADE_CURRENCIES } from "../lib/money";
import { ADMIN_LISTING_STATUSES } from "./listing-visibility";

/**
 * Admin create/update validation for Africa Trade catalogue listings
 * (`AfricaProduct`). Replaces the old POST handler, which had no schema,
 * defaulted any unknown country to Nigeria / "ng", and invented a seller name
 * and image when they were missing (audit H4).
 */

/** An image reference: an https URL or a site-relative path. Blocks javascript:, data: and the like. */
const imageUrl = z
  .string()
  .trim()
  .max(2000)
  .refine((value) => /^https:\/\/[^\s]+$/i.test(value) || /^\/[^\s/][^\s]*$/.test(value), {
    message: "Images must be https:// URLs or site paths starting with /.",
  });

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => (value.length ? value : null))
    .nullable()
    .optional();

const decimalAmount = z.union([z.number(), z.string().trim()]).transform((value, ctx) => {
  const text = String(value);
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(text)) {
    ctx.addIssue({ code: "custom", message: "Prices must be positive amounts with at most 2 decimals." });
    return z.NEVER;
  }
  return text;
});

export const priceTierSchema = z
  .object({
    minQuantity: z.coerce.number().positive().max(1_000_000_000),
    maxQuantity: z.coerce.number().positive().max(1_000_000_000).nullable().optional(),
    price: decimalAmount,
  })
  .refine((tier) => tier.maxQuantity == null || tier.maxQuantity >= tier.minQuantity, {
    message: "A tier's maximum quantity must be at least its minimum.",
    path: ["maxQuantity"],
  });

export const certificationSchema = z.object({
  name: z.string().trim().min(1).max(120),
  issuer: optionalText(120),
  // Only admins reach this schema, so they may mark a certificate VERIFIED
  // after checking the document; everything else is supplier-declared.
  status: z.enum(["SELF_DECLARED", "VERIFIED"]).default("SELF_DECLARED"),
});

const countryField = z
  .string()
  .trim()
  .min(1, "Country is required.")
  .max(100)
  .transform((value, ctx) => {
    const code = resolveAfricanCountryCode(value);
    if (!code) {
      ctx.addIssue({ code: "custom", message: "Choose one of the 54 African countries." });
      return z.NEVER;
    }
    return code;
  });

const statusField = z.preprocess(
  (value) => (typeof value === "string" ? value.toUpperCase() : value),
  z.enum(ADMIN_LISTING_STATUSES),
);

const listingFields = {
  title: z.string().trim().min(1, "Title is required.").max(300),
  description: optionalText(5000),
  category: z.string().trim().min(1, "Category is required.").max(100),
  /** Country name or ISO alpha-2 code; normalised to a lower-case code. */
  country: countryField,
  /** Free-text "listed by" label for rows with no supplier company. */
  seller: optionalText(200),
  companyId: z.string().trim().min(1).max(64).nullable().optional(),
  /** Legacy contact/reference field (stored in `productUrl`). Never shown publicly as a supplier phone. */
  contact: optionalText(2000),
  productUrl: optionalText(2000),
  price: optionalText(100),
  moq: optionalText(100),
  image: imageUrl.or(z.literal("")).optional(),
  images: z.array(imageUrl).max(12).optional(),
  status: statusField.optional(),
  isLatest: z.boolean().optional(),
  currency: z.enum(AFRICA_TRADE_CURRENCIES).nullable().optional().or(z.literal("").transform(() => null)),
  priceUnit: optionalText(40),
  priceTiers: z.array(priceTierSchema).max(10).nullable().optional(),
  availability: z.enum(["IN_STOCK", "MADE_TO_ORDER", "SEASONAL", "OUT_OF_STOCK"]).nullable().optional().or(z.literal("").transform(() => null)),
  leadTimeDays: z.coerce.number().int().min(1).max(365).nullable().optional(),
  supplyCapacity: optionalText(200),
  packaging: optionalText(500),
  hsCode: z
    .string()
    .trim()
    .regex(/^\d{4}(\.?\d{2}){0,3}$/, "HS codes are 4–10 digits, optionally dotted (e.g. 0901.11).")
    .nullable()
    .optional()
    .or(z.literal("").transform(() => null)),
  incoterms: z
    .array(z.enum(INCOTERMS))
    .max(INCOTERMS.length)
    .transform((codes) => [...new Set(codes)])
    .optional(),
  loadingPort: optionalText(120),
  samplesAvailable: z.boolean().nullable().optional(),
  certifications: z.array(certificationSchema).max(20).nullable().optional(),
};

export const africaListingCreateSchema = z
  .object(listingFields)
  .refine((data) => Boolean(data.companyId || data.seller), {
    message: "Link a supplier company or enter who listed this product.",
    path: ["seller"],
  });

export const africaListingPatchSchema = z
  .object({ id: z.string().trim().min(1).max(64), ...listingFields })
  .partial({
    title: true,
    category: true,
    country: true,
  });

export type AfricaListingCreateInput = z.infer<typeof africaListingCreateSchema>;
export type AfricaListingPatchInput = z.infer<typeof africaListingPatchSchema>;
