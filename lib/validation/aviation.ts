import { z } from "zod";

import {
  AVIATION_BUDGET_RANGES,
  AVIATION_CATEGORY_SLUGS,
  AVIATION_COUNTRIES,
  AVIATION_DEAL_TYPES,
  AVIATION_LISTING_DEAL_TYPES,
  AVIATION_UPLOAD_LIMITS,
} from "@/features/aviation/aviation-config";

const internationalPhoneRegex = /^\+?[\d\s\-()]{7,20}$/;
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Turns blank form values into undefined so optional fields stay optional. */
const optionalText = (max: number, message: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .optional()
    .transform((value) => value || undefined);

const requiredText = (min: number, max: number, requiredMessage: string) =>
  z.string({ error: requiredMessage }).trim().min(min, requiredMessage).max(max, `Please keep this under ${max} characters.`);

export const aviationRequestTypeSchema = z.enum(["requirement", "listing", "enquiry"], {
  error: "Please choose a request type.",
});

export const aviationSubmissionSchema = z.object({
  requestType: aviationRequestTypeSchema,
  nameCompany: requiredText(2, 200, "Name and company are required."),
  country: requiredText(2, 100, "Country is required."),
  email: z
    .string({ error: "Email address is required." })
    .trim()
    .min(1, "Email address is required.")
    .max(254, "Email address is too long.")
    .refine((value) => emailRegex.test(value), "Please enter a valid email address."),
  phone: z
    .string({ error: "Telephone is required." })
    .trim()
    .min(7, "Telephone is required.")
    .refine((value) => internationalPhoneRegex.test(value.replace(/\s+/g, "")), "Please enter a valid telephone number."),
  aircraftOrService: requiredText(2, 300, "Please describe the aircraft or service required."),
  dealType: z.enum(AVIATION_DEAL_TYPES, { error: "Please choose a deal type." }),
  budgetRange: z
    .union([z.enum(AVIATION_BUDGET_RANGES), z.literal("")])
    .optional()
    .transform((value) => value || undefined),
  requiredDate: z
    .string()
    .trim()
    .optional()
    .transform((value) => value || undefined)
    .refine((value) => !value || (/^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value))), "Please enter a valid date."),
  message: optionalText(5000, "Message is too long (5000 characters maximum)."),
  listingId: z
    .string()
    .trim()
    .max(64)
    .regex(/^[a-zA-Z0-9_-]*$/, "Invalid listing reference.")
    .optional()
    .transform((value) => value || undefined),
});

export type AviationSubmissionInput = z.infer<typeof aviationSubmissionSchema>;

type FileSignatureType = (typeof AVIATION_UPLOAD_LIMITS.mimeTypes)[number];

/** Identifies PDF/JPEG/PNG from file bytes so a renamed executable can't pass as a document. */
export function detectAviationFileType(bytes: Uint8Array): FileSignatureType | null {
  if (bytes.length >= 4 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) {
    return "application/pdf";
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    bytes.length >= 8 &&
    [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((byte, index) => bytes[index] === byte)
  ) {
    return "image/png";
  }
  return null;
}

/** Checks count, size and declared type before any bytes are read or stored. */
export function validateAviationFileList(files: readonly { name: string; size: number; type: string }[]): string | null {
  if (files.length > AVIATION_UPLOAD_LIMITS.maxFiles) {
    return `You can upload up to ${AVIATION_UPLOAD_LIMITS.maxFiles} files.`;
  }
  for (const file of files) {
    if (file.size <= 0) return `"${file.name}" is empty.`;
    if (file.size > AVIATION_UPLOAD_LIMITS.maxFileBytes) return `"${file.name}" is larger than 10 MB.`;
    if (!(AVIATION_UPLOAD_LIMITS.mimeTypes as readonly string[]).includes(file.type)) {
      return `"${file.name}" must be a PDF, JPG or PNG file.`;
    }
  }
  return null;
}

// ── Admin moderation ────────────────────────────────────────────────

export const aviationSubmissionStatusSchema = z.enum(["PENDING", "APPROVED", "REJECTED", "CLOSED"]);
export const aviationListingStatusSchema = z.enum(["PENDING", "APPROVED", "REJECTED", "ARCHIVED"]);

export const aviationSubmissionUpdateSchema = z
  .object({
    status: aviationSubmissionStatusSchema.optional(),
    adminNotes: z.string().trim().max(5000).nullable().optional(),
  })
  .refine((value) => value.status !== undefined || value.adminNotes !== undefined, "Nothing to update.");

const listingImageUrlSchema = z
  .string()
  .trim()
  .max(2000)
  .refine(
    (value) => value === "" || value.startsWith("https://") || value.startsWith("/images/"),
    "Image must be an https URL or a /images path.",
  );

/** Blank strings clear a field (null) while an omitted field stays untouched (undefined). */
const nullableText = (schema: z.ZodString) =>
  schema
    .nullable()
    .optional()
    .transform((value) => (value === undefined ? undefined : value || null));

const aviationListingFields = {
  title: requiredText(3, 200, "Title is required."),
  category: z.enum(AVIATION_CATEGORY_SLUGS, { error: "Please choose a category." }),
  country: z.enum(AVIATION_COUNTRIES.map((country) => country.name) as [string, ...string[]], {
    error: "Please choose a country from the list.",
  }),
  dealType: z.enum(AVIATION_LISTING_DEAL_TYPES, { error: "Please choose a deal type." }),
  priceLabel: nullableText(z.string().trim().max(100)),
  imageUrl: nullableText(listingImageUrlSchema),
  summary: nullableText(z.string().trim().max(2000)),
};

export const aviationListingCreateSchema = z.object({
  ...aviationListingFields,
  status: aviationListingStatusSchema.default("APPROVED"),
  sourceSubmissionId: z.string().trim().max(64).optional().transform((value) => value || undefined),
});

export const aviationListingUpdateSchema = z
  .object({
    title: aviationListingFields.title.optional(),
    category: aviationListingFields.category.optional(),
    country: aviationListingFields.country.optional(),
    dealType: aviationListingFields.dealType.optional(),
    priceLabel: aviationListingFields.priceLabel,
    imageUrl: aviationListingFields.imageUrl,
    summary: aviationListingFields.summary,
    status: aviationListingStatusSchema.optional(),
  })
  .refine((value) => Object.values(value).some((field) => field !== undefined), "Nothing to update.");
