import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { requireCompanyManager } from "@/lib/company-membership";
import prisma from "@/lib/prisma";
import { getStripe } from "@/lib/stripe";
import { getExchangeRate, convertEtbToUsd, convertUsdToEtb } from "@/lib/currency-formatting";
import { isValidBuyerPackageUpgrade } from "@/lib/buyer-package-upgrade";
import { isValidSellerPackageUpgrade } from "@/lib/seller-package-upgrade";

export const runtime = "nodejs";

const packageCheckoutSchema = z.object({
  packageId: z.string().min(1),
  companyId: z.string().min(1).optional(),
  currency: z.string().optional(),
  /** Where to send the buyer back to after checkout. Relative paths only. */
  returnTo: z.string().max(512).optional(),
});

function resolveBaseUrl(req: NextRequest) {
  return (
    process.env.NEXT_BASE_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.BETTER_AUTH_URL ||
    req.nextUrl.origin
  ).replace(/\/$/, "");
}

/**
 * Only same-origin relative paths are accepted — "//evil.com" and absolute
 * URLs are rejected so a crafted checkout request can't turn the Stripe
 * redirect into an open redirect.
 */
function sanitizeReturnPath(returnTo: string | undefined, fallback: string) {
  if (!returnTo) return fallback;
  if (!returnTo.startsWith("/") || returnTo.startsWith("//")) return fallback;
  return returnTo.split("#")[0];
}

function appendParams(path: string, params: Record<string, string>) {
  const [pathname, existingQuery] = path.split("?");
  const search = new URLSearchParams(existingQuery ?? "");
  for (const [key, value] of Object.entries(params)) search.set(key, value);
  return `${pathname}?${search.toString()}`;
}

export async function POST(req: NextRequest) {
  const session = await auth.api.getSession({ headers: req.headers });
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = packageCheckoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid package checkout request." },
      { status: 400 }
    );
  }

  const { packageId, companyId, returnTo } = parsed.data;
  const targetPackage = await prisma.servicePackage.findFirst({
    where: { id: packageId, isActive: true },
  });
  if (!targetPackage) {
    return NextResponse.json({ error: "Selected package is not available." }, { status: 404 });
  }

  const now = new Date();

  if (companyId) {
    const membership = await requireCompanyManager(session.user.id, companyId);
    if (!membership) {
      return NextResponse.json(
        { error: "Only a company owner or admin can purchase this package." },
        { status: 403 }
      );
    }

    const company = await prisma.company.findUnique({ where: { id: companyId } });
    // A company can hold packages for both tracks (see lib/company-access.ts),
    // so this doesn't require targetPackage.track to match the company's own
    // native businessTrack — only that it's an active seller package.
    if (!company || targetPackage.audience !== "SELLER") {
      return NextResponse.json(
        { error: "Selected package is not available for this company." },
        { status: 400 }
      );
    }

    const pending = await prisma.userSubscription.findFirst({
      where: {
        companyId,
        status: "PENDING",
        package: { audience: "SELLER", track: targetPackage.track },
      },
      select: { packageId: true, package: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    });
    if (pending) {
      return NextResponse.json(
        {
          error: `Your request for ${pending.package.name} is still pending. Complete or resolve it before choosing another seller package.`,
        },
        { status: 409 },
      );
    }

    // requestsRemaining > 0 so a company that has used up its lead allowance
    // can buy a fresh package before the time-based endDate — exhaustion is
    // its own cutoff, not just expiry (see lib/company-access.ts).
    const active = await prisma.userSubscription.findFirst({
      where: {
        companyId,
        status: "ACTIVE",
        endDate: { gte: now },
        requestsRemaining: { gt: 0 },
        package: { track: targetPackage.track },
      },
      include: { package: true },
    });
    if (active && !isValidSellerPackageUpgrade(active.package, targetPackage)) {
      return NextResponse.json(
        {
          error:
            active.packageId === targetPackage.id
              ? "This is already your active seller package."
              : "Choose a higher seller package that preserves your current features and allowances.",
        },
        { status: 409 }
      );
    }
  } else if (targetPackage.audience !== "BUYER") {
    return NextResponse.json(
      { error: "Seller package purchases require an eligible company." },
      { status: 400 }
    );
  } else {
    const pending = await prisma.userSubscription.findFirst({
      where: {
        userId: session.user.id,
        companyId: null,
        status: "PENDING",
        package: { audience: "BUYER", track: targetPackage.track },
      },
      select: { packageId: true, package: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    });
    if (pending && pending.packageId !== targetPackage.id) {
      return NextResponse.json(
        {
          error: `Your request for ${pending.package.name} is still pending. Complete or resolve that request before choosing another package.`,
        },
        { status: 409 },
      );
    }

    const active = await prisma.userSubscription.findFirst({
      where: {
        userId: session.user.id,
        companyId: null,
        status: "ACTIVE",
        endDate: { gte: now },
        package: { audience: "BUYER", track: targetPackage.track },
      },
      include: { package: true },
    });
    if (active && !isValidBuyerPackageUpgrade(active.package, targetPackage)) {
      return NextResponse.json(
        {
          error:
            active.packageId === targetPackage.id
              ? "This is already your active buyer package."
              : "Choose a package that preserves your current access and increases at least one feature or allowance.",
        },
        { status: 409 }
      );
    }
  }

  const preferredCurrency = (parsed.data.currency || targetPackage.currency || "ETB").toUpperCase();
  const exchangeRate = getExchangeRate();
  const isUSD = preferredCurrency === "USD";
  const rawPrice = Number(targetPackage.price);
  const baseCurrency = (targetPackage.currency || "ETB").toUpperCase();

  let finalPrice = rawPrice;
  if (isUSD && baseCurrency === "ETB") {
    finalPrice = convertEtbToUsd(rawPrice, exchangeRate);
  } else if (!isUSD && baseCurrency === "USD") {
    finalPrice = convertUsdToEtb(rawPrice, exchangeRate);
  }

  const amountInMinorUnits = Math.round(finalPrice * 100);
  if (!Number.isFinite(amountInMinorUnits) || amountInMinorUnits < 50) {
    return NextResponse.json(
      { error: "Package price is below Stripe's minimum charge amount." },
      { status: 400 }
    );
  }

  try {
    const baseUrl = resolveBaseUrl(req);
    const returnPath = sanitizeReturnPath(
      returnTo,
      `/packages?track=${targetPackage.track}&audience=${targetPackage.audience}`
    );
    const successPath = appendParams(returnPath, {
      payment: "success",
      packageId: targetPackage.id,
    });
    const cancelPath = appendParams(returnPath, { payment: "cancelled" });

    const stripeSession = await getStripe().checkout.sessions.create({
      success_url: `${baseUrl}${successPath}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}${cancelPath}`,
      payment_method_types: ["card"],
      mode: "payment",
      billing_address_collection: "auto",
      customer_email: session.user.email,
      line_items: [
        {
          price_data: {
            currency: preferredCurrency.toLowerCase(),
            product_data: {
              name: targetPackage.name,
              description: targetPackage.description,
            },
            unit_amount: amountInMinorUnits,
          },
          quantity: 1,
        },
      ],
      metadata: {
        flow: "PACKAGE_PURCHASE",
        userId: session.user.id,
        packageId: targetPackage.id,
        companyId: companyId ?? "",
      },
      payment_intent_data: {
        metadata: {
          flow: "PACKAGE_PURCHASE",
          userId: session.user.id,
          packageId: targetPackage.id,
          companyId: companyId ?? "",
        },
      },
    });

    return NextResponse.json({ url: stripeSession.url });
  } catch (error) {
    console.error("Stripe package checkout creation failed:", error);
    return new NextResponse("Internal server error", { status: 500 });
  }
}
