import { z } from "zod";
import { INCOTERMS } from "@/lib/validation/lead";
import { CONTACT_PHONE_ERROR, isValidContactPhone } from "@/lib/validation/phone";

/**
 * Africa Trade inquiry contract: what a buyer sends about one listing.
 *
 * The browser identifies the listing only. The supplier, the routing and the
 * buyer's identity are all resolved on the server — no company id from the
 * client is trusted (a requesting company is checked for membership).
 */
export const AFRICA_INQUIRY_UNITS = [
  "kg",
  "metric ton",
  "piece",
  "carton",
  "bag",
  "litre",
  "metre",
  "square metre",
  "container (20ft)",
  "container (40ft)",
  "set",
  "unit",
] as const;

export const africaInquirySchema = z.object({
  listingId: z.string().trim().min(1).max(64).regex(/^[A-Za-z0-9_-]+$/, "Invalid listing."),
  listingSource: z.enum(["catalog", "seller"]),
  quantity: z.coerce
    .number({ message: "Enter the quantity you need." })
    .positive("Quantity must be greater than zero.")
    .max(1_000_000_000, "Quantity is too large."),
  unit: z.string().trim().min(1, "Choose a unit.").max(40),
  message: z
    .string()
    .trim()
    .min(10, "Tell the supplier a little more (at least 10 characters).")
    .max(4000, "Message is too long (4000 characters maximum)."),
  phone: z
    .string()
    .trim()
    .min(7, "Phone number is required.")
    .max(32, "Phone number is too long.")
    .refine((value) => isValidContactPhone(value), CONTACT_PHONE_ERROR),
  incoterm: z.enum(INCOTERMS).optional(),
  destinationCountry: z
    .string()
    .trim()
    .regex(/^[A-Za-z]{2}$/, "Choose a destination country.")
    .transform((value) => value.toUpperCase())
    .optional(),
  /** Company workspace the buyer is acting for; membership is verified server-side. */
  requesterCompanyId: z.string().trim().min(1).max(64).optional(),
});

export type AfricaInquiryInput = z.infer<typeof africaInquirySchema>;

/** "1500" + "kg" → "1,500 kg". Used as the lead's requested amount. */
export function formatRequestedQuantity(quantity: number, unit: string): string {
  return `${quantity.toLocaleString("en-US", { maximumFractionDigits: 3 })} ${unit}`;
}

/** Largest JSON body the inquiry endpoint accepts. */
export const AFRICA_INQUIRY_MAX_BODY_BYTES = 16 * 1024;
