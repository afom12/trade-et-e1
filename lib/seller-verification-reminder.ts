/**
 * What a seller is told about verification. Sellers work from day one; the
 * documents are reviewed afterwards, so this is a reminder, never a wall.
 * Shared by the dashboard banner and the documents page.
 */

export type VerificationState = "NOT_SUBMITTED" | "IN_REVIEW" | "APPROVED" | "REJECTED" | "ESCALATED";

/** Documents an admin needs before the company can be verified. */
export const REQUIRED_VERIFICATION_DOCUMENTS = [
  { type: "TRADE_LICENSE", label: "Trade License" },
  { type: "TIN_CERTIFICATE", label: "TIN Certificate" },
] as const;

export type VerificationReminder = {
  /** "action": the seller has something to do; "info": nothing to do, just status. */
  tone: "action" | "info";
  title: string;
  body: string;
  /** Button label; the button opens the documents page. Absent for "info". */
  cta?: string;
};

export function missingVerificationDocuments(documentTypes: readonly string[]) {
  return REQUIRED_VERIFICATION_DOCUMENTS.filter((required) => !documentTypes.includes(required.type));
}

/** Uploaded documents are sent for review once both required ones are there. */
export function shouldSubmitForReview(status: VerificationState | null | undefined, documentTypes: readonly string[]) {
  const current = status ?? "NOT_SUBMITTED";
  return (current === "NOT_SUBMITTED" || current === "REJECTED") && missingVerificationDocuments(documentTypes).length === 0;
}

export function verificationReminder(input: {
  status: VerificationState | null | undefined;
  documentTypes: readonly string[];
  rejectionReason?: string | null;
}): VerificationReminder | null {
  const status = input.status ?? "NOT_SUBMITTED";
  if (status === "APPROVED") return null;

  if (status === "REJECTED") {
    return {
      tone: "action",
      title: "Please update your documents",
      body: input.rejectionReason?.trim()
        || "Our team couldn't accept one of your documents. Upload a clearer or updated copy. Your account keeps working meanwhile.",
      cta: "Update documents",
    };
  }

  if (status === "IN_REVIEW" || status === "ESCALATED") {
    return {
      tone: "info",
      title: "Documents under review",
      body: "You can keep selling while our team checks them. You'll get the Verified badge once approved.",
    };
  }

  const missing = missingVerificationDocuments(input.documentTypes);
  if (missing.length > 0) {
    return {
      tone: "action",
      title: `Add your ${missing.map((document) => document.label).join(" and ")}`,
      body: "Your account already works. Add them so we can verify your business and show the Verified badge to buyers.",
      cta: "Add documents",
    };
  }

  return {
    tone: "action",
    title: "Send your documents for review",
    body: "Your documents are uploaded. Send them so our team can verify your business.",
    cta: "Review documents",
  };
}
