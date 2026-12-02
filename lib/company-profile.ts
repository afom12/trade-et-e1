/**
 * Parsers and metrics for the public company storefront (/company/[id]).
 *
 * The company owns every piece of storefront copy through its dashboard
 * editor, and stores the list-shaped fields as plain text so they stay easy to
 * edit. These helpers turn that text into the structures the profile renders.
 *
 * Rule for this whole surface: nothing is invented. A field the company has
 * not filled in parses to an empty array, and the profile hides that section
 * rather than substituting placeholder content.
 */

export type ExportMarket = { name: string; share: string | null };
export type CompanyUpdate = { date: string | null; message: string };
export type LabelledEntry = { label: string; detail: string | null };

/** "United States:24%, Germany:18%" → [{ name, share }] */
export function parseExportMarkets(raw: string | null | undefined): ExportMarket[] {
  if (!raw?.trim()) return [];
  return raw
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const [name, share] = entry.split(":").map((part) => part.trim());
      return { name: name || entry, share: share || null };
    })
    .filter((market) => market.name.length > 0);
}

/** Newline-separated free text → trimmed, non-empty lines. */
export function parseLines(raw: string | null | undefined): string[] {
  if (!raw?.trim()) return [];
  return raw
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

/** "2026-05-12|New shipment to Europe" per line → [{ date, message }] */
export function parseCompanyUpdates(raw: string | null | undefined): CompanyUpdate[] {
  return parseLines(raw).map((line) => {
    const separator = line.indexOf("|");
    if (separator === -1) return { date: null, message: line };
    return {
      date: line.slice(0, separator).trim() || null,
      message: line.slice(separator + 1).trim(),
    };
  });
}

/** "ISO 22000|SGS Ethiopia" per line → [{ label, detail }] */
export function parseLabelledEntries(raw: string | null | undefined): LabelledEntry[] {
  return parseLines(raw)
    .map((line) => {
      const separator = line.indexOf("|");
      if (separator === -1) return { label: line, detail: null };
      return {
        label: line.slice(0, separator).trim(),
        detail: line.slice(separator + 1).trim() || null,
      };
    })
    .filter((entry) => entry.label.length > 0);
}

export type ResponseMetrics = {
  /** Inquiries received. Null when the company has never received one. */
  totalInquiries: number;
  /** Percentage of inquiries the company replied to, or null if none yet. */
  responseRate: number | null;
  /** Mean hours to first reply, or null when nothing has been answered. */
  avgResponseHours: number | null;
};

/**
 * Derives response performance from the company's actual lead inbox: an
 * inquiry counts as answered once the company itself has posted a reply.
 * Returns nulls rather than optimistic defaults when there is no history, so
 * the profile can omit the stat instead of claiming a rate the company has
 * not earned.
 */
export function computeResponseMetrics(
  leads: Array<{ createdAt: Date; replies: Array<{ createdAt: Date }> }>
): ResponseMetrics {
  const totalInquiries = leads.length;
  if (totalInquiries === 0) {
    return { totalInquiries: 0, responseRate: null, avgResponseHours: null };
  }

  const answered = leads.filter((lead) => lead.replies.length > 0);
  const responseRate = Math.round((answered.length / totalInquiries) * 100);

  if (answered.length === 0) {
    return { totalInquiries, responseRate, avgResponseHours: null };
  }

  const totalHours = answered.reduce((sum, lead) => {
    const elapsedMs = lead.replies[0].createdAt.getTime() - lead.createdAt.getTime();
    return sum + Math.max(0, elapsedMs) / 3_600_000;
  }, 0);

  const avgHours = totalHours / answered.length;
  return {
    totalInquiries,
    responseRate,
    // Sub-hour averages round to 1 rather than 0 — "0h response" reads as broken.
    avgResponseHours: avgHours < 1 ? 1 : Math.round(avgHours),
  };
}

/** Turns a document type enum into the label buyers see on the profile. */
export function formatDocumentType(type: string): string {
  const labels: Record<string, string> = {
    TRADE_LICENSE: "Commercial Trade License",
    BUSINESS_REGISTRATION: "Business Registration Certificate",
    TIN_CERTIFICATE: "TIN Certificate & Tax Compliance",
    ID_CARD: "Authorised Representative ID",
    OTHER: "Supporting Business Document",
  };
  return labels[type] ?? type.replaceAll("_", " ");
}
