"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Clock,
  CreditCard,
  Loader2,
  Package,
  RefreshCw,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PackagePaymentStatus } from "@/components/package-payment-status";

type BuyerSubscription = {
  id: string;
  status: "ACTIVE" | "PENDING" | "EXPIRED" | "CANCELLED";
  effectiveStatus: "ACTIVE" | "PENDING" | "EXPIRED" | "CANCELLED";
  packageId: string;
  packageName: string;
  track: "INTERNATIONAL_B2B" | "LOCAL_B2B";
  audience: "BUYER" | "SELLER";
  startDate: string;
  endDate: string;
  requestsRemaining: number;
  createdAt: string;
  amount: string;
  currency: string;
  paymentMethod: "CARD" | "SALES_ASSISTED";
  companyId: string | null;
};

const trackLabel = {
  INTERNATIONAL_B2B: "International B2B",
  LOCAL_B2B: "Local B2B",
} as const;

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-ET", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(value));
}

export function BuyerBillingSection() {
  const [subscriptions, setSubscriptions] = useState<BuyerSubscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSubscriptions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/packages/me", { cache: "no-store" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || "Could not load subscriptions.");
      }
      setSubscriptions(
        Array.isArray(data.subscriptions)
          ? data.subscriptions.filter(
              (subscription: BuyerSubscription) =>
                subscription.audience === "BUYER" && !subscription.companyId
            )
          : []
      );
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Could not load subscriptions."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSubscriptions();
  }, [loadSubscriptions]);

  return (
    <section id="billing" className="scroll-mt-24 space-y-3">
      <PackagePaymentStatus onActivated={loadSubscriptions} />

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#0c1726]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
              <CreditCard className="h-4 w-4 text-blue-600" />
              Payments &amp; Subscriptions
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Review buyer package payments, access periods, and renewal status.
            </p>
          </div>
          <Button asChild size="sm">
            <Link href="/packages?audience=BUYER">Browse buyer packages</Link>
          </Button>
        </div>

        <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50 px-3 py-2 text-[11px] text-blue-800 dark:border-blue-900 dark:bg-blue-950/30 dark:text-blue-200">
          Package payments are one-time purchases. Cards are not stored and packages do not renew automatically.
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
          </div>
        ) : error ? (
          <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-3 dark:border-rose-900 dark:bg-rose-950/30">
            <p className="flex items-center gap-2 text-xs font-semibold text-rose-700 dark:text-rose-300">
              <AlertCircle className="h-4 w-4" /> {error}
            </p>
            <Button size="sm" variant="outline" onClick={loadSubscriptions}>
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" /> Retry
            </Button>
          </div>
        ) : subscriptions.length === 0 ? (
          <div className="mt-4 flex flex-col items-center rounded-xl border-2 border-dashed border-slate-200 py-8 text-center dark:border-slate-800">
            <Package className="h-7 w-7 text-slate-300" />
            <p className="mt-2 text-sm font-bold text-slate-900 dark:text-white">
              No buyer subscriptions yet
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Choose a sourcing package to unlock verified supplier contacts.
            </p>
          </div>
        ) : (
          <div className="mt-4 grid gap-3 lg:grid-cols-2">
            {subscriptions.map((subscription) => {
              const status = subscription.effectiveStatus ?? subscription.status;
              const canRenew = status === "EXPIRED" || status === "CANCELLED";
              return (
                <Card key={subscription.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {subscription.packageName}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {trackLabel[subscription.track]}
                      </p>
                    </div>
                    <Badge
                      variant="outline"
                      className={
                        status === "ACTIVE"
                          ? "border-emerald-300 text-emerald-700 dark:text-emerald-300"
                          : status === "PENDING"
                            ? "border-amber-300 text-amber-700 dark:text-amber-300"
                            : "border-slate-300 text-slate-600 dark:text-slate-300"
                      }
                    >
                      {status === "ACTIVE" && <CheckCircle2 className="mr-1 h-3 w-3" />}
                      {status === "PENDING" && <Clock className="mr-1 h-3 w-3" />}
                      {status === "CANCELLED" ? "INACTIVE" : status}
                    </Badge>
                  </div>

                  <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <dt className="text-slate-400">Payment</dt>
                      <dd className="mt-0.5 font-semibold text-slate-800 dark:text-slate-200">
                        {Number(subscription.amount).toLocaleString()} {subscription.currency}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-400">Payment method</dt>
                      <dd className="mt-0.5 font-semibold text-slate-800 dark:text-slate-200">
                        {subscription.paymentMethod === "CARD" ? "Card (Stripe)" : "Sales assisted"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-400">Purchased</dt>
                      <dd className="mt-0.5 flex items-center gap-1 font-semibold text-slate-800 dark:text-slate-200">
                        <CalendarDays className="h-3 w-3" /> {formatDate(subscription.createdAt)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-400">{status === "PENDING" ? "Requested access" : "Access ends"}</dt>
                      <dd className="mt-0.5 font-semibold text-slate-800 dark:text-slate-200">
                        {status === "PENDING" ? "After approval" : formatDate(subscription.endDate)}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3 dark:border-slate-800">
                    <p className="text-[11px] font-semibold text-slate-500">
                      {status === "ACTIVE"
                        ? `${subscription.requestsRemaining} supplier unlocks remaining`
                        : status === "PENDING"
                          ? "Awaiting payment confirmation"
                          : status === "CANCELLED"
                            ? "Inactive — access was removed"
                            : "This package no longer grants access"}
                    </p>
                    {canRenew && (
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/packages?audience=BUYER&track=${subscription.track}`}>
                          Renew
                        </Link>
                      </Button>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
