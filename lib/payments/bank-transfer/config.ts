import { z } from "zod";

/**
 * Official receiving accounts for manual bank transfers (wires above the
 * Chapa cap, proforma-invoiced enterprise purchases). Configured per
 * environment so account numbers never live in source control.
 *
 * BANK_TRANSFER_ACCOUNTS='[{"bankName":"Commercial Bank of Ethiopia","accountName":"TradeEthiopia PLC","accountNumber":"...","branch":"...","swiftCode":"CBETETAA","currency":"ETB"}]'
 */
const accountSchema = z.object({
  bankName: z.string().trim().min(2).max(120),
  accountName: z.string().trim().min(2).max(160),
  accountNumber: z.string().trim().min(4).max(64),
  branch: z.string().trim().max(120).optional(),
  swiftCode: z.string().trim().max(20).optional(),
  currency: z.enum(["ETB", "USD"]).default("ETB"),
});

export type BankTransferAccount = z.infer<typeof accountSchema>;

export type BankTransferConfig = {
  /** Empty when no account is configured; the UI then routes to the sales desk. */
  accounts: BankTransferAccount[];
  salesEmail: string | null;
  salesPhone: string;
  /** Days a proforma invoice price is held. */
  validityDays: number;
  sellerLegalName: string;
  sellerTin: string | null;
};

const DEFAULT_VALIDITY_DAYS = 7;

export function parseBankTransferAccounts(raw: string | undefined): BankTransferAccount[] {
  if (!raw?.trim()) return [];
  try {
    const parsed = z.array(accountSchema).max(6).safeParse(JSON.parse(raw));
    if (parsed.success) return parsed.data;
    console.error("[bank-transfer] BANK_TRANSFER_ACCOUNTS is invalid:", parsed.error.issues[0]?.message);
  } catch {
    console.error("[bank-transfer] BANK_TRANSFER_ACCOUNTS is not valid JSON.");
  }
  return [];
}

export function getBankTransferConfig(env: Record<string, string | undefined> = process.env): BankTransferConfig {
  const validity = Number.parseInt(env.PROFORMA_VALIDITY_DAYS ?? "", 10);
  const email = env.SALES_DESK_EMAIL?.trim();
  return {
    accounts: parseBankTransferAccounts(env.BANK_TRANSFER_ACCOUNTS),
    salesEmail: email && z.email().safeParse(email).success ? email : null,
    salesPhone: env.SALES_DESK_PHONE?.trim() || "9665",
    validityDays: Number.isFinite(validity) && validity > 0 && validity <= 90 ? validity : DEFAULT_VALIDITY_DAYS,
    sellerLegalName: env.INVOICE_SELLER_LEGAL_NAME?.trim() || "TradeEthiopia",
    sellerTin: env.INVOICE_SELLER_TIN?.trim() || null,
  };
}
