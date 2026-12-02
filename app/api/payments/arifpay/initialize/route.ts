import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { requireCompanyManager } from "@/lib/company-membership";
import { HttpError } from "@/lib/new-pkgcontroller/errors";
import {
  ArifpayAmountLimitError,
  ArifpayApiError,
  ArifpayConfigurationError,
  createArifpayPackageCheckout,
} from "@/lib/payments/arifpay";

import { ARIFPAY_UNAVAILABLE_MESSAGE, canStartCheckout } from "@/lib/payments/checkout-providers";

export const runtime = "nodejs";

const packageCheckoutSchema = z
  .object({
    packageId: z.string().trim().min(1),
    companyId: z.string().trim().min(1),
    returnTo: z.string().trim().max(512).optional(),
    phone: z.string().trim().optional(),
  })
  .strict();

function resolveBaseUrl(req: NextRequest) {
  return (
    process.env.NEXT_BASE_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.BETTER_AUTH_URL ||
    req.nextUrl.origin
  ).replace(/\/$/, "");
}

function safeReturnPath(path: string | undefined) {
  if (!path || !path.startsWith("/") || path.startsWith("//")) return "/packages";
  return path.split("#")[0];
}

export async function POST(req: NextRequest) {
  // New ArifPay checkouts are switched off (lib/payments/checkout-providers.ts).
  if (!canStartCheckout("ARIFPAY")) {
    return NextResponse.json({ error: ARIFPAY_UNAVAILABLE_MESSAGE, code: "PROVIDER_DISABLED" }, { status: 503 });
  }
  const session = await auth.api.getSession({ headers: req.headers });
  if (!session?.user?.id || !session.user.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = packageCheckoutSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid ArifPay checkout request." },
      { status: 400 },
    );
  }

  if (!(await requireCompanyManager(session.user.id, parsed.data.companyId))) {
    return NextResponse.json(
      { error: "Only a company owner or admin can purchase this package." },
      { status: 403 },
    );
  }

  try {
    const checkout = await createArifpayPackageCheckout({
      userId: session.user.id,
      email: session.user.email,
      phone: parsed.data.phone,
      companyId: parsed.data.companyId,
      packageId: parsed.data.packageId,
      returnPath: safeReturnPath(parsed.data.returnTo),
      baseUrl: resolveBaseUrl(req),
    });
    return NextResponse.json(checkout);
  } catch (error) {
    if (error instanceof ArifpayAmountLimitError) {
      return NextResponse.json(error.toJSON(), { status: error.status });
    }
    if (error instanceof ArifpayConfigurationError) {
      console.error("ArifPay configuration error:", error.message);
      return NextResponse.json(
        { error: "ArifPay payments are temporarily unavailable. Please try again later or pay by card." },
        { status: 503 },
      );
    }
    if (error instanceof HttpError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("ArifPay package checkout initialization failed:", error);
    return NextResponse.json(
      { error: error instanceof ArifpayApiError ? error.message : "ArifPay checkout could not be initialized." },
      { status: 502 },
    );
  }
}
