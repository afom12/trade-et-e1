import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { requireCompanyManager } from "@/lib/company-membership";
import { HttpError } from "@/lib/new-pkgcontroller/errors";
import {
  ChapaAmountLimitError,
  ChapaApiError,
  ChapaConfigurationError,
  ChapaEmailError,
  createChapaPackageCheckout,
} from "@/lib/payments/chapa";

export const runtime = "nodejs";

const packageCheckoutSchema = z.object({
  packageId: z.string().trim().min(1),
  companyId: z.string().trim().min(1),
  returnTo: z.string().trim().max(512).optional(),
}).strict();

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
  const session = await auth.api.getSession({ headers: req.headers });
  if (!session?.user?.id || !session.user.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = packageCheckoutSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid Chapa checkout request." },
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
    const checkout = await createChapaPackageCheckout({
      userId: session.user.id,
      email: session.user.email,
      name: session.user.name,
      companyId: parsed.data.companyId,
      packageId: parsed.data.packageId,
      returnPath: safeReturnPath(parsed.data.returnTo),
      baseUrl: resolveBaseUrl(req),
    });
    return NextResponse.json(checkout);
  } catch (error) {
    if (error instanceof ChapaAmountLimitError || error instanceof ChapaEmailError) {
      return NextResponse.json(error.toJSON(), { status: error.status });
    }
    if (error instanceof ChapaConfigurationError) {
      // A test key in production: never open a checkout that moves no money.
      console.error("Chapa is misconfigured:", error.message);
      return NextResponse.json({ error: "Chapa payments are temporarily unavailable. Please pay by card or try again later." }, { status: 503 });
    }
    if (error instanceof HttpError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Chapa package checkout initialization failed:", error);
    // Chapa's own messages are safe to show; anything else stays in server logs.
    return NextResponse.json(
      { error: error instanceof ChapaApiError ? error.message : "Chapa checkout could not be initialized." },
      { status: 502 },
    );
  }
}
