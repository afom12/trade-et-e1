import { NextResponse } from "next/server";
import {
  ChapaPaymentMismatchError,
  chapaTransactionReferenceSchema,
  reconcileChapaPackagePayment,
} from "@/lib/payments/chapa";

export const runtime = "nodejs";

/**
 * Chapa's `callback_url`. The request is unsigned, so its contents are only a
 * hint: the transaction reference triggers a server-to-server verification,
 * and the reported status is never trusted.
 */
async function handleCallback(transactionReference: unknown) {
  const parsed = chapaTransactionReferenceSchema.safeParse(transactionReference);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid Chapa transaction reference." }, { status: 400 });
  }

  try {
    const intent = await reconcileChapaPackagePayment(parsed.data);
    return NextResponse.json({ status: intent.status });
  } catch (error) {
    if (error instanceof ChapaPaymentMismatchError) {
      console.error("Rejected Chapa callback:", error.message);
      return NextResponse.json({ error: "Transaction does not match a known payment." }, { status: 409 });
    }
    console.error("Chapa callback reconciliation failed:", error);
    return NextResponse.json({ error: "Payment status could not be confirmed." }, { status: 502 });
  }
}

/** Chapa names the reference `trx_ref` on callbacks and `tx_ref` elsewhere. */
function referenceFrom(query: URLSearchParams) {
  return query.get("trx_ref") ?? query.get("tx_ref");
}

export async function GET(req: Request) {
  return handleCallback(referenceFrom(new URL(req.url).searchParams));
}

export async function POST(req: Request) {
  const body: unknown = await req.json().catch(() => null);
  const fields = body && typeof body === "object" ? body as Record<string, unknown> : {};
  return handleCallback(fields.trx_ref ?? fields.tx_ref ?? referenceFrom(new URL(req.url).searchParams));
}
