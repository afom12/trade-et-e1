import { z } from "zod";

export const BUSINESS_SECTORS = [
  "Agriculture & Agro-Processing (Coffee, Oilseeds, Pulses, Livestock)",
  "Manufacturing & Industrial Production",
  "Import & Export Trading",
  "Wholesale & Retail Distribution",
  "Technology, Fintech & IT Services",
  "Construction, Mining & Real Estate",
  "Hospitality, Tourism & Travel",
  "Healthcare & Pharmaceuticals",
  "Transport, Logistics & Freight Forwarding",
  "Renewable Energy & Utilities",
  "Banking, Finance & Investment",
  "Other / General Business",
] as const;

export const APPLICANT_TYPES = [
  "Entrepreneur / Startup",
  "SME / Existing Business",
  "Exporter",
  "Importer",
  "Investor",
  "Diaspora Investor",
  "Corporate Company",
  "Cooperative / Association",
  "International Organization",
  "Other",
] as const;

export const CONSULTANCY_SERVICES = [
  "Initial Business Consultation",
  "Executive Business Consultation",
  "Corporate & International Consultation",
  "Business / Project Idea Development",
  "Import, Export & Market Entry",
  "Export Readiness",
  "B2B Buyer / Supplier Connection",
  "Full SME Business Setup",
  "Investment-Grade Project Development",
  "Full Business Execution & Management",
  "Other / Not Sure",
] as const;

export const NEED_DESCRIPTIONS = [
  "Starting a new business",
  "Growing an existing business",
  "Business experiencing challenges",
  "Looking to import",
  "Looking to export",
  "Looking for buyers",
  "Looking for suppliers",
  "Entering a new market",
  "Looking for investment/funding",
  "Preparing an investment project",
  "Business restructuring",
  "Other",
] as const;

export const INVESTMENT_SIZES = [
  "Under ETB 500K",
  "ETB 500K–2M",
  "ETB 2M–10M",
  "ETB 10M–50M",
  "ETB 50M+",
  "Not Yet Determined",
] as const;

export const TIMELINES = [
  "Immediately",
  "Within 7 Days",
  "Within 30 Days",
  "1–3 Months",
  "Planning Stage",
] as const;

export const PREFERRED_MODES = [
  "In Person",
  "Online",
  "Phone",
  "No Preference",
] as const;

/**
 * Phone validation is intentionally relaxed compared to the Lead form:
 * consultancy targets international visitors and diaspora investors who
 * may have non-Ethiopian numbers.
 */
const internationalPhoneRegex = /^\+?[\d\s\-()]{7,20}$/;

export const consultancyApplicationSchema = z.object({
  fullName: z.string().min(2, "Full name is required (minimum 2 characters)."),
  companyOrg: z
    .string()
    .trim()
    .optional()
    .transform((v) => v || undefined),
  phone: z
    .string()
    .min(7, "Phone number is required.")
    .refine(
      (val) => internationalPhoneRegex.test(val.replace(/\s+/g, "")),
      "Please enter a valid phone number."
    ),
  email: z
    .string()
    .trim()
    .min(1, "Email address is required.")
    .refine(
      (val) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
      "Invalid email address format."
    ),
  countryCity: z.string().min(2, "Country / City is required."),
  applicantType: z.string().min(1, "Please select your applicant type."),
  serviceInterested: z.string().min(1, "Please select a service."),
  needDescription: z.string().min(1, "Please describe your need."),
  sector: z.string().optional(),
  businessDetails: z
    .string()
    .min(10, "Please provide at least 10 characters about your business or challenge.")
    .max(5000, "Description is too long (5000 characters maximum)."),
  investmentSize: z.string().optional(),
  timeline: z.string().optional(),
  documentUrl: z.string().url().optional().or(z.literal("")),
  preferredMode: z.string().optional(),
  disclaimerAccepted: z
    .boolean()
    .refine((v) => v === true, "You must accept the disclaimer to proceed."),
  attachmentName: z.string().max(255).optional(),
  attachmentType: z.string().max(100).optional(),
  attachmentData: z.string().max(15_000_000).optional(), // base64 data url up to ~10MB file
});

export type ConsultancyApplicationInput = z.infer<typeof consultancyApplicationSchema>;
