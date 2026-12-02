import { z } from "zod";

export const documentTypeSchema = z.enum([
  "TRADE_LICENSE",
  "BUSINESS_REGISTRATION",
  "TIN_CERTIFICATE",
  "ID_CARD",
  "OTHER",
]);

export type DocumentTypeInput = z.infer<typeof documentTypeSchema>;

/** Human labels for the document types, shared by the upload UI. */
export const DOCUMENT_TYPE_LABELS: Record<DocumentTypeInput, string> = {
  TRADE_LICENSE: "Trade License",
  BUSINESS_REGISTRATION: "Business Registration",
  TIN_CERTIFICATE: "TIN Certificate",
  ID_CARD: "ID Card (Owner / Manager)",
  OTHER: "Other Supporting Document",
};

export const companyDocumentSchema = z.object({
  companyId: z.string().min(1, "companyId is required."),
  type: documentTypeSchema,
  fileUrl: z.string().min(1, "A stored file URL is required."),
  originalFileName: z.string().optional(),
  mimeType: z.string().optional(),
  issueDate: z.string().optional(),
  expiryDate: z.string().optional(),
});

export const companyVerificationSubmissionSchema = z.object({
  companyId: z.string().min(1, "companyId is required."),
  action: z.literal("submit"),
});

export type CompanyDocumentInput = z.infer<typeof companyDocumentSchema>;
