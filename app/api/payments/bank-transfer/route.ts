import { NextResponse } from "next/server";
import { requireAuthApi } from "@/lib/require-auth";
import { consumeApiRateLimit } from "@/lib/api-rate-limit";
import { HttpError } from "@/lib/new-pkgcontroller/errors";
import { PACKAGE_MANAGER_REQUESTS_LINK } from "@/lib/new-pkgcontroller/request-notifications";
import { sendTransactionalEmail } from "@/lib/email/send";
import { bankTransferProformaEmail, bankTransferSalesNotificationEmail } from "@/lib/email/templates";
import {
  bankTransferRequestSchema,
  proformaPath,
  requestBankTransferProforma,
  type Proforma,
} from "@/lib/payments/bank-transfer/proforma";

export const runtime = "nodejs";

const money = (amount: number, currency: string) =>
  `${amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;

function emailDetails(proforma: Proforma) {
  return {
    proformaNumber: proforma.number,
    packageName: proforma.item.name,
    companyName: proforma.billTo.legalName,
    amountLabel: money(proforma.total.amount, proforma.total.currency),
    etbAmountLabel: proforma.etbEquivalent ? money(proforma.etbEquivalent.amount, "ETB") : null,
    validUntil: new Date(proforma.validUntil).toLocaleDateString("en-US", { dateStyle: "long" }),
    purchaseOrder: proforma.purchaseOrder,
    accounts: proforma.payment.accounts,
    invoicePath: proformaPath(proforma.subscriptionId),
  };
}

/**
 * POST /api/payments/bank-transfer — enterprise bank-transfer intake.
 *
 * Files a pending manual-payment request for the package and returns its
 * proforma invoice with the official receiving accounts. Used when a purchase
 * is above the Chapa cap or the buyer prefers a domestic wire.
 */
export async function POST(request: Request) {
  const auth = await requireAuthApi();
  if (auth.error) return auth.error;
  const { user } = auth.session;

  const parsed = bankTransferRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid request." }, { status: 400 });
  }

  const rateLimit = await consumeApiRateLimit({
    namespace: "bank-transfer-proforma",
    identity: user.id,
    limit: 10,
    windowMs: 60 * 60 * 1000,
  });
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: "Too many invoice requests. Please wait before trying again." },
      { status: 429, headers: { "Retry-After": String(rateLimit.retryAfterSeconds) } },
    );
  }

  try {
    const { proforma, created } = await requestBankTransferProforma(
      { id: user.id, name: user.name },
      parsed.data,
    );

    // Emails go out once per issued invoice; re-opening an existing one is silent.
    if (created) {
      const details = emailDetails(proforma);
      sendTransactionalEmail({
        kind: "bank-transfer.proforma",
        to: user.email,
        replyTo: proforma.payment.salesEmail ?? undefined,
        ...bankTransferProformaEmail({ ...details, userName: user.name }),
      });
      if (proforma.payment.salesEmail) {
        sendTransactionalEmail({
          kind: "bank-transfer.sales-notify",
          to: proforma.payment.salesEmail,
          replyTo: user.email,
          ...bankTransferSalesNotificationEmail({
            ...details,
            requesterName: user.name,
            requesterEmail: user.email,
            reviewPath: proforma.source === "manager" ? PACKAGE_MANAGER_REQUESTS_LINK : "/dashboard/packages",
          }),
        });
      }
    }

    return NextResponse.json(
      { proforma, invoiceUrl: proformaPath(proforma.subscriptionId), created },
      { status: created ? 201 : 200 },
    );
  } catch (error) {
    if (error instanceof HttpError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Bank transfer proforma request failed:", error);
    return NextResponse.json({ error: "The proforma invoice could not be prepared. Please try again." }, { status: 500 });
  }
}
