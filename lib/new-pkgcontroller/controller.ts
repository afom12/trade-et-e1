import { reconcileOpenChapaPayments } from "@/lib/payments/chapa/package-payments";
import { getServerExchangeRate } from "@/lib/exchange-rate";
import { adminSubscriptionWhere, statusFilter } from "./admin-filters";
import { packageRequestNotification } from "@/lib/new-pkgcontroller/request-notifications";
import { createAdminNotifications } from "@/features/notifications/server/notify";
import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/require-auth";
import { requireAdminPermission } from "./rbac";
import { requireCompanyManager, requireCompanyMember } from "@/lib/company-membership";
import { initialPlans } from "./catalog";
import { randomUUID } from "node:crypto";
import {
  checkoutSchema,
  effectiveStatus,
  paymentEditSchema,
  paymentVoidSchema,
  isCardPayment,
  marketplaces,
  marketSchema,
  paymentChannel,
  planPatchSchema,
  planSchema,
  requestSchema,
  reviewSchema,
  selectionSchema,
  serviceCodes,
  validateCoverage,
} from "./policy";
import { getNewPkgAccess, requireNewPkgFeature, NewPkgAccessError } from "./access";
import { withCatalogLock, withCompanyLock } from "./locking";
import { recordAuditEvent } from "./audit";
import { logger } from "./logger";
import { canTransition } from "./state-machine";
import { HttpError, fail } from "./errors";
import { activatePendingSubscription } from "./activation";
import { createNewPkgRequest } from "./requests";
import { assertCompanyCountryAllowsPurchase, scopeCompanyPlans } from "./country-policy";
import { settleOpenPayments } from "./open-payments";
import { decidePurchase, loadHeldPackages, purchaseFields, quotedCharge } from "./purchase-policy";
import { convertUsdToEtb } from "@/lib/currency-formatting";
import { CHAPA_MAX_AMOUNT } from "@/lib/payments/chapa/schemas";
import { closeAbandonedCheckout, minorUnits, NEW_PKG_CHECKOUT_FLOW, reconcileNewPkgCheckouts, stripeChargeForPlan } from "./stripe-checkout";
import { getStripe } from "@/lib/stripe";

const json = NextResponse.json;

function endpoint(handler: (req: Request) => Promise<Response>) {
  return async (req: Request) => {
    try {
      return await handler(req);
    } catch (error) {
      if (error instanceof NewPkgAccessError) return json({ error: error.message }, { status: 403 });
      if (error instanceof HttpError) return json({ error: error.message }, { status: error.status });
      if (error instanceof z.ZodError) return json({ error: error.issues[0]?.message ?? "Invalid input." }, { status: 400 });
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === "P2002") {
          const target = String(error.meta?.target ?? "");
          if (target.includes("paymentReference")) {
            return json({ error: "This payment reference is already recorded on another subscription. Enter the unique bank or transfer reference for this payment." }, { status: 409 });
          }
          return json({ error: "This slug, request, or payment reference already exists." }, { status: 409 });
        }
        if (error.code === "P2025") return json({ error: "Record not found." }, { status: 404 });
        if (error.code === "P2034") return json({ error: "Concurrent update. Please retry." }, { status: 409 });
      }
      logger.error("PACKAGE_CONTROLLER_UNHANDLED_ERROR", {
        message: error instanceof Error ? error.message : String(error),
      });
      const message =
        error instanceof Error && process.env.NODE_ENV !== "production"
          ? error.message
          : "Package operation failed.";
      return json({ error: message }, { status: 500 });
    }
  };
}

async function body(req: Request) {
  return req.json().catch(() => fail(400, "Invalid JSON."));
}


const pageSchema = z.object({
  page: z.coerce.number().int().min(1).max(100000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});

function pagination(params: URLSearchParams) {
  const { page, limit } = pageSchema.parse(Object.fromEntries(params));
  return { page, limit, skip: (page - 1) * limit };
}

export const catalogGET = endpoint(async req => {
  const params = new URL(req.url).searchParams;
  // No marketplace filter = the full active catalog (seller packages page).
  const requested = params.getAll("marketplace");
  const selected = requested.length ? selectionSchema.parse(requested) : null;
  const plans = await prisma.newPkgPlan.findMany({
    where: { isActive: true, ...(selected ? { marketplaces: { hasSome: selected } } : {}) },
    orderBy: [{ currency: "asc" }, { price: "asc" }],
  });
  const exchangeRate = await getServerExchangeRate();
  return json({
    controller: "new pkgcontroller",
    selectedMarketplaces: selected ?? [],
    packages: plans.map(p => ({
      ...p,
      paymentChannel: paymentChannel(p),
      checkoutAmounts: checkoutAmounts(p, exchangeRate),
      coversEntireSelection: selected ? selected.every(m => p.marketplaces.includes(m)) : true,
    })),
  });
});

/**
 * What each gateway charges for a plan: Chapa always in ETB, Stripe always in
 * USD, converted at the shared server rate. Null for free plans.
 */
function checkoutAmounts(plan: { price: Prisma.Decimal; currency: string }, exchangeRate: number) {
  if (paymentChannel(plan) === "FREE") return null;
  const price = Number(plan.price);
  const chapaEtb = plan.currency.toUpperCase() === "USD" ? convertUsdToEtb(price, exchangeRate) : price;
  return {
    chapaEtb,
    chapaAvailable: Math.round(chapaEtb * 100) <= Math.round(CHAPA_MAX_AMOUNT * 100),
    stripeUsd: stripeChargeForPlan(plan, exchangeRate).amount,
  };
}

export const marketsGET = endpoint(async () => json({ marketplaces, serviceCodes }));

export const requestPOST = endpoint(async req => {
  const auth = await requireAuthApi();
  if (auth.error) return auth.error;
  const input = requestSchema.parse(await body(req));
  if (!(await requireCompanyManager(auth.session.user.id, input.companyId))) {
    fail(403, "Company owner or admin required.");
  }

  // Scoped to this company: Company A requests do not block other companies
  const result = await createNewPkgRequest({
    userId: auth.session.user.id,
    userName: auth.session.user.name,
    ...input,
  });

  return json(result, { status: result.replayed ? 200 : 201 });
});

export const subscriptionsGET = endpoint(async req => {
  const auth = await requireAuthApi();
  if (auth.error) return auth.error;
  const params = new URL(req.url).searchParams;
  const companyId = z.string().min(1).parse(params.get("companyId"));
  if (!(await requireCompanyMember(auth.session.user.id, companyId))) {
    fail(403, "Active company membership required.");
  }
  // Activates paid card checkouts whose webhook never arrived, so the
  // post-checkout poll sees ACTIVE.
  await reconcileNewPkgCheckouts(companyId);
  const { page, limit, skip } = pagination(params);
  const where = { companyId, ...statusFilter(params.get("status")) };
  const [rows, total] = await Promise.all([
    prisma.newPkgSubscription.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip,
      take: limit,
    }),
    prisma.newPkgSubscription.count({ where }),
  ]);
  return json({ page, limit, total, subscriptions: rows.map(s => ({ ...s, effectiveStatus: effectiveStatus(s) })) });
});

export const accessGET = endpoint(async req => {
  const auth = await requireAuthApi();
  if (auth.error) return auth.error;
  const params = new URL(req.url).searchParams;
  const companyId = z.string().min(1).parse(params.get("companyId"));
  const marketplace = marketSchema.parse(params.get("marketplace"));
  if (!(await requireCompanyMember(auth.session.user.id, companyId))) {
    fail(403, "Active company membership required.");
  }
  return json(await getNewPkgAccess(companyId, marketplace));
});

export const accessPOST = endpoint(async req => {
  const auth = await requireAuthApi();
  if (auth.error) return auth.error;
  const input = z
    .object({ companyId: z.string().min(1).max(100), marketplace: marketSchema, service: z.enum(serviceCodes) })
    .strict()
    .parse(await body(req));
  if (!(await requireCompanyMember(auth.session.user.id, input.companyId))) {
    fail(403, "Active company membership required.");
  }
  return json({ allowed: true, access: await requireNewPkgFeature(input.companyId, input.marketplace, input.service) });
});

function resolveBaseUrl(req: Request) {
  return (
    process.env.NEXT_BASE_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.BETTER_AUTH_URL ||
    new URL(req.url).origin
  ).replace(/\/$/, "");
}

/** Same-origin relative paths only, so checkout can't become an open redirect. */
function returnPath(returnTo: string | undefined) {
  const fallback = "/mydashboard/seller/packages";
  if (!returnTo || !returnTo.startsWith("/") || returnTo.startsWith("//") || returnTo.includes("\\")) return fallback;
  return returnTo.split("#")[0];
}

function withParams(path: string, params: Record<string, string>) {
  const [pathname, query] = path.split("?");
  const search = new URLSearchParams(query ?? "");
  for (const [key, value] of Object.entries(params)) search.set(key, value);
  return `${pathname}?${search.toString()}`;
}

/**
 * International (USD) packages: create pending subscriptions and redirect to
 * one Stripe Checkout session. The Stripe webhook activates them all once the
 * payment succeeds.
 */
export const checkoutPOST = endpoint(async req => {
  const auth = await requireAuthApi();
  if (auth.error) return auth.error;
  const input = checkoutSchema.parse(await body(req));
  const userId = auth.session.user.id;
  if (!(await requireCompanyManager(userId, input.companyId))) {
    fail(403, "Company owner or admin required.");
  }
  // A Chapa checkout paid in the meantime counts before deciding this purchase.
  await reconcileOpenChapaPayments(input.companyId);

  const result = await withCompanyLock(input.companyId, async tx => {
    const plans = await scopeCompanyPlans(tx, input.companyId,
      await tx.newPkgPlan.findMany({ where: { id: { in: input.planIds }, isActive: true } }));
    if (plans.length !== input.planIds.length) return fail(404, "A selected package is unavailable.");
    if (plans.some(plan => paymentChannel(plan) === "FREE")) {
      return fail(400, "Free packages do not require Stripe checkout.");
    }
    const covered = [...new Set(plans.flatMap(plan => plan.marketplaces))];
    if (!validateCoverage(covered, plans)) {
      return fail(400, "Selected packages must not cover the same marketplace twice.");
    }
    await assertCompanyCountryAllowsPurchase(tx, input.companyId, { marketplaces: covered, gateway: "STRIPE" });

    // One payable checkout per marketplace: resume the identical card checkout,
    // close any other card or Chapa checkout, refuse while a bank transfer is pending.
    const open = await settleOpenPayments(tx, {
      companyId: input.companyId,
      marketplaces: covered,
      planIds: input.planIds,
      gateway: "STRIPE",
      actorId: userId,
    });
    if (open.resumeStripeSessionId) {
      const session = await getStripe().checkout.sessions.retrieve(open.resumeStripeSessionId);
      const rows = await tx.newPkgSubscription.findMany({ where: { checkoutSessionId: open.resumeStripeSessionId, status: "PENDING" } });
      if (session.url && rows.length) return { url: session.url, subscriptions: rows, plans };
    }
    if (await tx.newPkgSubscription.findFirst({
      where: { companyId: input.companyId, status: "PENDING", marketplaces: { hasSome: covered } },
    })) {
      return fail(409, "An overlapping package request is already pending admin approval.");
    }

    // Upgrade-only / renewal policy, decided before any money is taken.
    const now = new Date();
    const exchangeRate = await getServerExchangeRate();
    const quotes = new Map<string, ReturnType<typeof decidePurchase>>();
    for (const plan of plans) {
      const quote = decidePurchase(plan, await loadHeldPackages(tx, input.companyId, plan.marketplaces, now), now, exchangeRate);
      if (quote.blocked) return fail(409, quote.blocked.message);
      quotes.set(plan.id, quote);
    }

    const requestKey = randomUUID();
    const subscriptions = [];
    for (const plan of plans) {
      const quote = quotes.get(plan.id)!;
      const stripeCharge = { amount: quotedCharge(quote, "USD"), currency: "USD" as const };
      subscriptions.push(await tx.newPkgSubscription.create({
        data: {
          userId,
          companyId: input.companyId,
          planId: plan.id,
          requestKey,
          selectedMarketplaces: covered,
          planName: plan.name,
          marketplaces: plan.marketplaces,
          price: stripeCharge.amount,
          currency: stripeCharge.currency,
          catalogPrice: plan.price,
          catalogCurrency: plan.currency,
          exchangeRate: plan.currency === "ETB" ? exchangeRate : null,
          ...purchaseFields(quote, "USD", exchangeRate),
          termMonths: plan.termMonths,
          termDays: plan.termDays,
          maxListings: plan.maxListings,
          services: plan.services,
          paymentMethod: "STRIPE",
          events: {
            create: {
              actorId: userId,
              action: "REQUEST",
              eventType: "CHECKOUT_STARTED",
              newStatus: "PENDING",
            },
          },
        },
      }));
    }
    await createAdminNotifications(tx, subscriptions.map(subscription => packageRequestNotification({
      id: subscription.id,
      planName: subscription.planName,
      requestedBy: auth.session.user.name,
      createdAt: subscription.createdAt,
      source: "manager",
      cardCheckout: true,
    })));
    return { url: null, subscriptions, plans };
  });

  const subscriptionIds = result.subscriptions.map(s => s.id);
  if (result.url) return json({ subscriptionIds, url: result.url });

  const back = returnPath(input.returnTo);
  const baseUrl = resolveBaseUrl(req);
  const metadata = {
    flow: NEW_PKG_CHECKOUT_FLOW,
    companyId: input.companyId,
    subscriptionIds: subscriptionIds.join(","),
    userId,
  };

  try {
    const session = await getStripe().checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      customer_email: auth.session.user.email,
      client_reference_id: subscriptionIds[0],
      success_url: `${baseUrl}${withParams(back, { payment: "success", subscriptionId: subscriptionIds.join(",") })}`,
      cancel_url: `${baseUrl}${withParams(back, { payment: "cancelled" })}`,
      line_items: result.subscriptions.map(subscription => ({
        quantity: 1,
        price_data: {
          currency: subscription.currency.toLowerCase(),
          unit_amount: minorUnits(subscription.price),
          product_data: {
            name: subscription.planName,
            description: result.plans.find(plan => plan.id === subscription.planId)?.description,
          },
        },
      })),
      metadata,
      payment_intent_data: { metadata },
    });
    await prisma.newPkgSubscription.updateMany({
      where: { id: { in: subscriptionIds } },
      data: { checkoutSessionId: session.id },
    });
    return json({ subscriptionIds, url: session.url }, { status: 201 });
  } catch (error) {
    // Don't leave pending requests blocking the company if Stripe failed.
    await withCompanyLock(input.companyId, tx =>
      closeAbandonedCheckout(tx, null, "Card checkout could not be started.", userId, subscriptionIds),
    );
    logger.error("PACKAGE_STRIPE_CHECKOUT_FAILED", {
      subscriptionIds,
      message: error instanceof Error ? error.message : String(error),
    });
    return fail(502, "Card payment could not be started. Please try again.");
  }
});

export const standardMarketplaceSections = [
  { slug: "local-shop", name: "Local Shop (B2C)", description: "Open your digital shop to Ethiopian customers." },
  { slug: "local-b2b", name: "Local B2B", description: "Sell and connect across Ethiopia." },
  { slug: "africa-b2b", name: "Africa B2B", description: "Trade across Africa." },
  { slug: "global-market", name: "Global Market", description: "Sell worldwide with direct export and shipping support." },
  { slug: "international-b2b", name: "International B2B", description: "Connect with international buyers." },
] as const;

// Admin Catalog Management
export const adminMarketplacesGET = endpoint(async () => {
  const auth = await requireAdminPermission("PACKAGE_VIEW");
  if (auth.error) return auth.error;
  return json({ marketplaces: standardMarketplaceSections.map(section => ({ ...section, id: `static-${section.slug}` })) });
});

export const adminMarketplacesPOST = endpoint(async () => {
  const auth = await requireAdminPermission("PACKAGE_MANAGE");
  if (auth.error) return auth.error;
  return json({ error: "Marketplaces are fixed and cannot be created." }, { status: 405 });
});

export const adminMarketplacesPATCH = endpoint(async () => {
  const auth = await requireAdminPermission("PACKAGE_MANAGE");
  if (auth.error) return auth.error;
  return json({ error: "Marketplaces are fixed and cannot be edited." }, { status: 405 });
});

export const adminMarketplacesDELETE = endpoint(async () => {
  const auth = await requireAdminPermission("PACKAGE_MANAGE");
  if (auth.error) return auth.error;
  return json({ error: "Marketplaces are fixed and cannot be deleted." }, { status: 405 });
});

export const adminPlansGET = endpoint(async req => {
  const auth = await requireAdminPermission("PACKAGE_VIEW");
  if (auth.error) return auth.error;
  const params = new URL(req.url).searchParams;
  if (params.get("catalog") === "standard") {
    const packages = await prisma.newPkgPlan.findMany({
      where: { slug: { in: initialPlans.map(plan => plan.slug) } },
      include: { _count: { select: { subscriptions: true } } },
    });
    return json({ packages, total: packages.length });
  }
  const { page, limit, skip } = pagination(params);
  const where =
    params.get("catalog") === "custom"
      ? { slug: { notIn: initialPlans.map(plan => plan.slug) } }
      : {};
  const [packages, total] = await Promise.all([
    prisma.newPkgPlan.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip,
      take: limit,
      include: { _count: { select: { subscriptions: true } } },
    }),
    prisma.newPkgPlan.count({ where }),
  ]);
  return json({ packages, total, page, limit });
});

export const adminPlansPOST = endpoint(async req => {
  const auth = await requireAdminPermission("PACKAGE_MANAGE");
  if (auth.error) return auth.error;
  const data = planSchema.parse(await body(req));
  const created = await withCatalogLock(async tx => {
    const existing = await tx.newPkgPlan.findUnique({
      where: { slug: data.slug },
      select: { isActive: true },
    });
    if (existing) {
      fail(
        409,
        existing.isActive
          ? `A package with the slug "${data.slug}" already exists. Choose a different slug.`
          : `An archived package with the slug "${data.slug}" already exists. Enable Show archived to restore or edit it.`,
      );
    }
    if (data.catalogMarketplaceId && !await tx.newPkgMarketplace.findUnique({ where: { id: data.catalogMarketplaceId } })) {
      return fail(400, "Marketplace section not found.");
    }
    if (data.catalogMarketplaceId && initialPlans.some(plan => plan.slug === data.slug)) return fail(400, "This package slug is reserved for the standard catalog.");
    return tx.newPkgPlan.create({ data });
  });
  logger.adminAction(auth.session.user.id, "PACKAGE_CREATED", { planId: created.id, slug: created.slug });
  return json({ package: created }, { status: 201 });
});

export const adminPlansPATCH = endpoint(async req => {
  const auth = await requireAdminPermission("PACKAGE_MANAGE");
  if (auth.error) return auth.error;
  const input = z.object({ id: z.string().min(1), changes: planPatchSchema }).strict().parse(await body(req));
  const updated = await withCatalogLock(async tx => {
    const current = await tx.newPkgPlan.findUnique({ where: { id: input.id } });
    if (!current) return fail(404, "Package not found.");
    // Idempotent restore: if already active and changing to active, return current
    if (input.changes.isActive === true && current.isActive === true && Object.keys(input.changes).length === 1) {
      return current;
    }
    const data = planSchema.parse({
      slug: current.slug,
      name: current.name,
      description: current.description,
      marketplaces: current.marketplaces,
      price: Number(current.price),
      currency: current.currency,
      termMonths: current.termMonths,
      termDays: current.termDays,
      maxListings: current.maxListings,
      services: current.services,
      isActive: current.isActive,
      catalogMarketplaceId: current.catalogMarketplaceId,
      ...input.changes,
    });
    if (data.catalogMarketplaceId && !await tx.newPkgMarketplace.findUnique({ where: { id: data.catalogMarketplaceId } })) return fail(400, "Marketplace section not found.");
    if (data.catalogMarketplaceId && initialPlans.some(plan => plan.slug === data.slug)) return fail(400, "This package slug is reserved for the standard catalog.");
    return tx.newPkgPlan.update({ where: { id: input.id }, data });
  });
  logger.adminAction(auth.session.user.id, "PACKAGE_UPDATED", { planId: input.id, changes: input.changes });
  return json({ package: updated });
});

export const adminPlansDELETE = endpoint(async req => {
  const auth = await requireAdminPermission("PACKAGE_MANAGE");
  if (auth.error) return auth.error;
  const id = z.string().min(1).parse(new URL(req.url).searchParams.get("id"));
  const archived = await withCatalogLock(async tx => {
    const current = await tx.newPkgPlan.findUnique({ where: { id } });
    if (!current) return fail(404, "Package not found.");
    if (!current.isActive) return current; // Idempotent archive
    return tx.newPkgPlan.update({ where: { id }, data: { isActive: false } });
  });
  logger.adminAction(auth.session.user.id, "PACKAGE_ARCHIVED", { planId: id });
  return json({ package: archived });
});

export const seedPOST = endpoint(async () => {
  const auth = await requireAdminPermission("PACKAGE_MANAGE");
  if (auth.error) return auth.error;
  const result = await withCatalogLock(async tx => {
    let created = 0;
    for (const data of initialPlans) {
      if (!(await tx.newPkgPlan.findUnique({ where: { slug: data.slug } }))) {
        await tx.newPkgPlan.create({ data: planSchema.parse(data) });
        created++;
      }
    }
    return { created };
  });
  logger.adminAction(auth.session.user.id, "CATALOG_SEEDED", { created: result.created });
  return json(result);
});

export const adminSubscriptionsGET = endpoint(async req => {
  const auth = await requireAdminPermission("SUBSCRIPTION_VIEW");
  if (auth.error) return auth.error;
  const params = new URL(req.url).searchParams;
  const { page, limit, skip } = pagination(params);
  const where = adminSubscriptionWhere(params);

  const [subscriptions, total] = await Promise.all([
    prisma.newPkgSubscription.findMany({
      where,
      skip,
      take: limit,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      include: {
        // Only the fields the history panel renders; skips large metadata JSON.
        events: { orderBy: { createdAt: "asc" }, select: { id: true, action: true, note: true, createdAt: true, eventType: true, previousStatus: true, newStatus: true, replacementSubscriptionId: true } },
        company: { select: { displayName: true } },
        user: { select: { name: true, email: true } },
      },
    }),
    prisma.newPkgSubscription.count({ where }),
  ]);
  return json({ subscriptions: subscriptions.map(s => ({ ...s, effectiveStatus: effectiveStatus(s) })), total, page, limit });
});

export const adminSubscriptionsPATCH = endpoint(async req => {
  const reqBody = await body(req);
  const input = reviewSchema.parse(reqBody);
  const requiredPermission = input.action === "CANCEL" ? "SUBSCRIPTION_CANCEL" : "SUBSCRIPTION_APPROVE";
  const auth = await requireAdminPermission(requiredPermission);
  if (auth.error) return auth.error;

  const idempotencyKey =
    req.headers.get("idempotency-key") ||
    req.headers.get("x-idempotency-key") ||
    (typeof reqBody === "object" && reqBody !== null && "idempotencyKey" in reqBody ? String(reqBody.idempotencyKey) : null);

  const target = await prisma.newPkgSubscription.findUnique({
    where: { id: input.id },
    select: { companyId: true },
  });
  if (!target) return fail(404, "Subscription not found.");

  // Scoped to this company: Approvals for company A do not block company B!
  const subscription = await withCompanyLock(target.companyId, async tx => {
    // Acquire row-level lock on the target subscription
    await tx.$executeRaw`SELECT id FROM "new_pkg_subscriptions" WHERE id = ${input.id} FOR UPDATE`;

    const current = await tx.newPkgSubscription.findUnique({
      where: { id: input.id },
      include: { plan: true },
    });
    if (!current) return fail(404, "Subscription not found.");

    const now = new Date();

    // Idempotency check:
    if (idempotencyKey) {
      if (input.action === "APPROVE" && current.status === "ACTIVE") {
        if (!input.paymentReference || current.paymentReference === input.paymentReference) {
          logger.idempotentReplay(auth.session.user.id, current.id, "APPROVE");
          return current;
        }
      }
      if (input.action === "REJECT" && current.status === "REJECTED") {
        logger.idempotentReplay(auth.session.user.id, current.id, "REJECT");
        return current;
      }
      if (input.action === "CANCEL" && current.status === "CANCELLED") {
        logger.idempotentReplay(auth.session.user.id, current.id, "CANCEL");
        return current;
      }
    }

    if (input.action === "CANCEL") {
      if (effectiveStatus(current, now) !== "ACTIVE") {
        logger.unexpectedStateTransition(auth.session.user.id, current.id, current.status, "CANCEL");
        fail(409, "Only active subscriptions can be cancelled.");
      }
    } else if (current.status !== "PENDING") {
      logger.unexpectedStateTransition(auth.session.user.id, current.id, current.status, input.action);
      fail(409, "Only pending requests can be reviewed.");
    }

    if (!canTransition(current.status, input.action)) {
      fail(409, `Cannot transition subscription from ${current.status} with action ${input.action}.`);
    }

    if (input.action === "APPROVE") {
      if (!current.plan.isActive) {
        logger.failedApproval(auth.session.user.id, current.id, "Package archived", { planId: current.planId });
        fail(409, "The requested package has been archived. Reject it and request an available package.");
      }
      if (!current.price.equals(input.paidAmount)) {
        logger.failedApproval(auth.session.user.id, current.id, "Payment amount mismatch", {
          expected: current.price,
          received: input.paidAmount,
        });
        fail(400, "Confirmed payment must equal the requested price in its original currency.");
      }
      if (input.paidAmount > 0 && (!input.paymentReference || !input.paidAt)) {
        fail(400, "Paid packages require a payment reference and payment timestamp.");
      }

      const paidAt = input.paidAt ? new Date(input.paidAt) : null;
      if (paidAt && (paidAt > now || paidAt < current.createdAt)) {
        logger.failedApproval(auth.session.user.id, current.id, "Payment timestamp out of valid bounds", { paidAt, now, createdAt: current.createdAt });
        fail(400, "Payment time must fall between request creation and approval.");
      }

      const activated = await activatePendingSubscription(
        tx,
        current,
        {
          actorId: auth.session.user.id,
          paidAmount: input.paidAmount,
          paidAt,
          paymentReference: input.paymentReference ?? null,
          note: input.note,
        },
        now,
      );
      await tx.notification.create({ data: {
        userId: current.userId,
        type: "PACKAGE_APPROVED",
        title: `Package approved: ${current.planName}`,
        link: "/mydashboard/seller/packages",
      } });
      return activated;
    }

    // Handle REJECT or CANCEL
    const targetStatus = input.action === "REJECT" ? "REJECTED" : "CANCELLED";
    const updated = await tx.newPkgSubscription.update({
      where: { id: input.id },
      data: {
        reviewedBy: auth.session.user.id,
        reviewNote: input.note,
        status: targetStatus,
        ...(input.action === "CANCEL" ? { endDate: now } : {}),
      },
    });

    await recordAuditEvent(tx, {
      subscriptionId: current.id,
      actorId: auth.session.user.id,
      action: input.action,
      eventType: input.action === "REJECT" ? "SUBSCRIPTION_REJECTED" : "SUBSCRIPTION_CANCELLED",
      previousStatus: current.status,
      newStatus: targetStatus,
      note: input.note,
    });

    await tx.notification.create({ data: {
      userId: current.userId,
      type: input.action === "REJECT" ? "PACKAGE_REJECTED" : "PACKAGE_CANCELLED",
      title: `Package ${input.action === "REJECT" ? "rejected" : "cancelled"}: ${current.planName}`,
      body: input.note,
      link: "/mydashboard/seller/packages",
    } });
    return updated;
  });

  // A rejected card request must not stay payable. Best-effort: if it was paid
  // in the meantime, the webhook records the payment for admin review.
  if (input.action === "REJECT" && subscription.paymentMethod === "STRIPE" && subscription.checkoutSessionId) {
    await getStripe().checkout.sessions.expire(subscription.checkoutSessionId).catch(error => {
      logger.error("PACKAGE_STRIPE_EXPIRE_FAILED", {
        subscriptionId: subscription.id,
        message: error instanceof Error ? error.message : String(error),
      });
    });
  }

  return json({ subscription });
});

/**
 * Corrects the reference or received time of a recorded local payment.
 * Card payments are verified by Stripe and stay read-only.
 */
export const adminPaymentsPATCH = endpoint(async req => {
  const auth = await requireAdminPermission("SUBSCRIPTION_APPROVE");
  if (auth.error) return auth.error;
  const input = paymentEditSchema.parse(await body(req));

  const target = await prisma.newPkgSubscription.findUnique({ where: { id: input.id }, select: { companyId: true } });
  if (!target) return fail(404, "Payment not found.");

  const updated = await withCompanyLock(target.companyId, async tx => {
    await tx.$executeRaw`SELECT id FROM "new_pkg_subscriptions" WHERE id = ${input.id} FOR UPDATE`;
    const current = await tx.newPkgSubscription.findUniqueOrThrow({ where: { id: input.id } });
    if (!current.paidAmount || Number(current.paidAmount) <= 0 || !current.paymentReference || !current.paidAt) {
      return fail(409, "This subscription has no recorded payment to edit.");
    }
    if (current.paymentVoidedAt) return fail(409, "This payment was deleted and cannot be edited.");
    if (isCardPayment(current)) {
      return fail(409, "Card payments are verified by Stripe and cannot be edited.");
    }

    const paymentReference = input.paymentReference ?? current.paymentReference;
    const paidAt = input.paidAt ? new Date(input.paidAt) : current.paidAt;
    if (paidAt > new Date() || paidAt < current.createdAt) {
      return fail(400, "Payment time must fall between request creation and now.");
    }
    if (paymentReference === current.paymentReference && paidAt.getTime() === current.paidAt.getTime()) {
      return fail(400, "Nothing changed.");
    }
    if (paymentReference !== current.paymentReference) {
      const existingRef = await tx.newPkgSubscription.findFirst({
        where: { paymentReference, id: { not: current.id } },
      });
      if (existingRef) {
        logger.duplicatePaymentAttempt(auth.session.user.id, paymentReference, { subscriptionId: current.id });
        return fail(409, "This payment reference is already recorded on another subscription.");
      }
    }

    const saved = await tx.newPkgSubscription.update({
      where: { id: current.id },
      data: { paymentReference, paidAt },
    });
    await recordAuditEvent(tx, {
      subscriptionId: current.id,
      actorId: auth.session.user.id,
      action: "PAYMENT_EDITED",
      eventType: "PAYMENT_EDITED",
      previousStatus: current.status,
      newStatus: current.status,
      note: input.note,
      metadata: {
        previous: { paymentReference: current.paymentReference, paidAt: current.paidAt },
        next: { paymentReference, paidAt },
      },
    });
    return saved;
  });

  return json({ payment: updated });
});

/**
 * "Delete" a recorded local payment: a soft delete that keeps the row and
 * audit trail (no destructive DELETE). The payment leaves the ledger and
 * revenue, and its reference is freed so it can be recorded correctly again.
 * Package access is not changed; cancel it separately if it was not paid.
 */
export const adminPaymentsDELETE = endpoint(async req => {
  const auth = await requireAdminPermission("SUBSCRIPTION_APPROVE");
  if (auth.error) return auth.error;
  const input = paymentVoidSchema.parse(await body(req));

  const target = await prisma.newPkgSubscription.findUnique({ where: { id: input.id }, select: { companyId: true } });
  if (!target) return fail(404, "Payment not found.");

  const voided = await withCompanyLock(target.companyId, async tx => {
    await tx.$executeRaw`SELECT id FROM "new_pkg_subscriptions" WHERE id = ${input.id} FOR UPDATE`;
    const current = await tx.newPkgSubscription.findUniqueOrThrow({ where: { id: input.id } });
    if (current.paymentVoidedAt) return current; // Idempotent repeat
    if (!current.paidAmount || Number(current.paidAmount) <= 0 || !current.paidAt) {
      return fail(409, "This subscription has no recorded payment to delete.");
    }
    // Card payments can be removed from history too, but Stripe is not refunded
    // here, and the Stripe id is kept: it identifies a real charge and must
    // never be recorded against another subscription.
    const card = isCardPayment(current);

    const now = new Date();
    const saved = await tx.newPkgSubscription.update({
      where: { id: current.id },
      data: {
        paymentVoidedAt: now,
        paymentVoidedBy: auth.session.user.id,
        paymentVoidReason: input.note,
        ...(card ? {} : { paymentReference: null }),
      },
    });
    await recordAuditEvent(tx, {
      subscriptionId: current.id,
      actorId: auth.session.user.id,
      action: "PAYMENT_DELETED",
      eventType: "PAYMENT_VOIDED",
      previousStatus: current.status,
      newStatus: current.status,
      note: input.note,
      metadata: {
        paymentReference: current.paymentReference,
        paidAmount: current.paidAmount.toString(),
        paidAt: current.paidAt,
        currency: current.currency,
        cardPayment: card,
      },
    });
    return saved;
  });

  return json({ payment: voided });
});

export const analyticsGET = endpoint(async req => {
  const auth = await requireAdminPermission("REVENUE_VIEW");
  if (auth.error) return auth.error;
  const params = new URL(req.url).searchParams;
  const { page, limit, skip } = pagination(params);
  const now = new Date();
  const from = params.has("from")
    ? new Date(z.iso.datetime().parse(params.get("from")))
    : new Date(now.getTime() - 30 * 86400000);
  const to = params.has("to") ? new Date(z.iso.datetime().parse(params.get("to"))) : now;
  if (from >= to || to.getTime() - from.getTime() > 366 * 86400000) {
    fail(400, "Choose an increasing date range of at most 366 days.");
  }
  const planId = params.get("planId") || undefined;
  const currencyFilter = z.enum(["ETB", "USD"]).optional().parse(params.get("currency")?.trim() || undefined);
  const marketplaceFilter = z.enum(marketplaces).optional().parse(params.get("marketplace")?.trim() || undefined);
  // Package, currency and marketplace scope every report query, including request and active counts.
  const scope: Prisma.NewPkgSubscriptionWhereInput = {
    ...(planId ? { planId } : {}),
    ...(currencyFilter ? { currency: currencyFilter } : {}),
    ...(marketplaceFilter ? { marketplaces: { has: marketplaceFilter } } : {}),
  };

  const where: Prisma.NewPkgSubscriptionWhereInput = {
    paidAt: { gte: from, lt: to },
    paidAmount: { gt: 0 },
    // Payments deleted from Payment history are kept but excluded from revenue.
    paymentVoidedAt: null,
    ...scope,
  };

  // view=summary skips payment rows; view=payments skips aggregates. Omitted returns both.
  const view = z.enum(["summary", "payments"]).optional().parse(params.get("view") || undefined);
  const wantSummary = view !== "payments";
  const wantRows = view !== "summary";
  const planClause = planId ? Prisma.sql`AND "planId" = ${planId}` : Prisma.empty;
  const currClause = currencyFilter ? Prisma.sql`AND "currency" = ${currencyFilter}` : Prisma.empty;
  const marketClause = marketplaceFilter ? Prisma.sql`AND ${marketplaceFilter} = ANY("marketplaces")` : Prisma.empty;

  const [
    byCurrency,
    byPackage,
    byMarketplaceCoverage,
    daily,
    sales,
    requestStatuses,
    totalSales,
    activeSubscriptions,
  ] = await Promise.all([
    !wantSummary ? Promise.resolve([]) : prisma.newPkgSubscription.groupBy({
      by: ["currency"],
      where,
      _sum: { paidAmount: true },
      _count: { _all: true },
      _avg: { paidAmount: true },
    }),
    !wantSummary ? Promise.resolve([]) : prisma.newPkgSubscription.groupBy({
      by: ["planId", "planName", "currency"],
      where,
      _sum: { paidAmount: true },
      _count: { _all: true },
      orderBy: { _sum: { paidAmount: "desc" } },
    }),
    !wantSummary ? Promise.resolve([]) : prisma.newPkgSubscription.groupBy({
      by: ["marketplaces", "currency"],
      where,
      _sum: { paidAmount: true },
      _count: { _all: true },
    }),
    !wantSummary ? Promise.resolve([]) : prisma.$queryRaw<{ date: string; currency: string; revenue: string; sales: number }[]>(Prisma.sql`
      SELECT to_char(date_trunc('day', "paidAt"), 'YYYY-MM-DD') AS date,
        currency, SUM("paidAmount")::text AS revenue, COUNT(*)::int AS sales
      FROM "new_pkg_subscriptions"
      WHERE "paidAt" >= ${from} AND "paidAt" < ${to} AND "paidAmount" > 0 AND "paymentVoidedAt" IS NULL ${planClause} ${currClause} ${marketClause}
      GROUP BY date_trunc('day', "paidAt"), currency ORDER BY date_trunc('day', "paidAt"), currency
    `),
    !wantRows ? Promise.resolve([]) : prisma.newPkgSubscription.findMany({
      where,
      orderBy: [{ paidAt: "desc" }, { id: "desc" }],
      skip,
      take: limit,
      select: {
        id: true,
        companyId: true,
        userId: true,
        planId: true,
        planName: true,
        marketplaces: true,
        currency: true,
        paidAmount: true,
        paidAt: true,
        approvedAt: true,
        createdAt: true,
        startDate: true,
        endDate: true,
        status: true,
        paymentReference: true,
        paymentMethod: true,
        reviewedBy: true,
        company: { select: { displayName: true } },
        user: { select: { name: true, email: true } },
      },
    }),
    !wantSummary ? Promise.resolve([]) : prisma.newPkgSubscription.groupBy({
      by: ["status"],
      where: { createdAt: { gte: from, lt: to }, ...scope },
      _count: { _all: true },
    }),
    prisma.newPkgSubscription.count({ where }),
    !wantSummary ? Promise.resolve(0) : prisma.newPkgSubscription.count({
      where: { ...statusFilter("ACTIVE"), ...scope },
    }),
  ]);

  const result = {
    byCurrency,
    byPackage,
    byMarketplaceCoverage,
    daily,
    sales,
    requestStatuses,
    totalSales,
    activeSubscriptions,
  };

  return json({
    from,
    to,
    timezone: "UTC",
    revenueBasis: "Confirmed gross payments; excludes free plans. Cancellation does not refund a payment.",
    page,
    limit,
    ...result,
  });
});

/**
 * Paginated Audit Events query endpoint.
 */
export const adminEventsGET = endpoint(async req => {
  const auth = await requireAdminPermission("SUBSCRIPTION_VIEW");
  if (auth.error) return auth.error;
  const params = new URL(req.url).searchParams;
  const { page, limit, skip } = pagination(params);
  const subscriptionId = params.get("subscriptionId") || undefined;
  const actorId = params.get("actorId") || undefined;
  const action = params.get("action") || undefined;

  const where: Prisma.NewPkgEventWhereInput = {
    ...(subscriptionId ? { subscriptionId } : {}),
    ...(actorId ? { actorId } : {}),
    ...(action ? { action } : {}),
  };

  const [events, total] = await Promise.all([
    prisma.newPkgEvent.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        subscription: {
          select: {
            id: true,
            planName: true,
            company: { select: { displayName: true } },
          },
        },
      },
    }),
    prisma.newPkgEvent.count({ where }),
  ]);

  return json({ events, total, page, limit });
});
