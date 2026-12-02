"use client";

import { Check, Sparkles, ShieldCheck, PhoneCall, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export interface PackageData {
  id: string;
  slug: string;
  name: string;
  description: string;
  price: number | string;
  currency: string;
  priceETB?: number;
  priceUSD?: number;
  formattedETB?: string;
  formattedUSD?: string;
  durationDays: number;
  maxRequests: number;
  features: Record<string, unknown> | string[] | unknown;
  isPopular?: boolean;
  maxListings?: number;
  featuredListings?: boolean;
  verifiedBadgeEligible?: boolean;
  leadAccess?: boolean;
  analyticsAccess?: boolean;
  prioritySupport?: boolean;
  marketplaceVisibility?: boolean;
  sellerCanPostProducts?: boolean;
  sellerCanMessage?: boolean;
  sellerCanViewProfiles?: boolean;
  sellerCanAccessSupplierContacts?: boolean;
  sellerCanReceiveInquiries?: boolean;
  sellerCanRespondDemands?: boolean;
  companyProfileVisibility?: boolean;
  maxTeamMembers?: number;
  buyerCanMessageSuppliers?: boolean;
  buyerCanPostRequests?: boolean;
  buyerCanSaveProducts?: boolean;
  buyerCanViewSupplierProfiles?: boolean;
  buyerCanUnlockSupplierContacts?: boolean;
  buyerSelfServeUnlock?: boolean;
  buyerMaxRfqs?: number;
  buyerMaxSavedProducts?: number;
  track?: "INTERNATIONAL_B2B" | "LOCAL_B2B";
  audience?: "SELLER" | "BUYER";
}

interface PackageCardProps {
  pkg: PackageData;
  displayCurrency?: "USD" | "ETB";
  isCurrentPlan?: boolean;
  isPendingPlan?: boolean;
  hasActivePlan?: boolean;
  activePlanName?: string;
  isRecommended?: boolean;
  isUpgrade?: boolean;
  upgradeBlocked?: boolean;
  purchaseBlockedReason?: string;
  onRequestLeadCallback: (pkg: PackageData) => void;
  onInspectDetails: (pkg: PackageData) => void;
  onPayWithCard?: (pkg: PackageData) => void;
  onPayWithChapa?: (pkg: PackageData) => void;
  onPayWithArifpay?: (pkg: PackageData) => void;
  purchasing?: boolean;
  loading?: boolean;
}

export function PackageCard({
  pkg,
  displayCurrency = "ETB",
  isCurrentPlan = false,
  isPendingPlan = false,
  hasActivePlan = false,
  activePlanName,
  isRecommended = false,
  isUpgrade = false,
  upgradeBlocked = false,
  purchaseBlockedReason,
  onRequestLeadCallback,
  onInspectDetails,
  onPayWithCard,
  onPayWithChapa,
  onPayWithArifpay,
  purchasing = false,
  loading = false,
}: PackageCardProps) {
  const priceValue = typeof pkg.price === "number" ? pkg.price : parseFloat(String(pkg.price));
  const rawFeatures = pkg.features as Record<string, unknown> | string[] | undefined;

  let summaryList: string[] = [];

  if (rawFeatures && typeof rawFeatures === "object" && !Array.isArray(rawFeatures)) {
    if (Array.isArray(rawFeatures.summary)) {
      summaryList = rawFeatures.summary as string[];
    } else if (Array.isArray(rawFeatures.whatsIncluded)) {
      summaryList = (rawFeatures.whatsIncluded as string[]).slice(0, 4);
    }
  } else if (Array.isArray(rawFeatures)) {
    summaryList = rawFeatures.slice(0, 4);
  }

  const entitlementHighlights = [
    pkg.maxListings != null && `${pkg.maxListings >= 9999 ? "Unlimited" : pkg.maxListings} active product posts`,
    pkg.leadAccess && "Lead inbox access",
    pkg.prioritySupport && "Priority support service",
    pkg.sellerCanPostProducts && "Post products",
    pkg.sellerCanMessage && "Message buyers",
    pkg.sellerCanViewProfiles && "View company profiles",
    pkg.sellerCanAccessSupplierContacts && "Access supplier contacts",
    pkg.sellerCanReceiveInquiries && "Receive buyer inquiries",
    pkg.sellerCanRespondDemands && "Respond to buyer demands",
    pkg.companyProfileVisibility && "Public company profile",
    pkg.audience === "BUYER" &&
      pkg.buyerCanMessageSuppliers &&
      "Message suppliers",
    pkg.audience === "BUYER" && pkg.buyerCanPostRequests && "Post buying requests",
    pkg.audience === "BUYER" && pkg.buyerCanViewSupplierProfiles && "View supplier profiles",
    pkg.audience === "BUYER" && pkg.buyerCanUnlockSupplierContacts && "Unlock supplier contacts",
    pkg.audience === "BUYER" && pkg.buyerCanSaveProducts && "Save products",
    pkg.audience === "BUYER" &&
      pkg.buyerCanPostRequests &&
      pkg.buyerMaxRfqs != null &&
      `${pkg.buyerMaxRfqs >= 999 ? "Unlimited" : pkg.buyerMaxRfqs} buying requests per 30 days`,
    pkg.audience === "BUYER" &&
      pkg.buyerCanUnlockSupplierContacts &&
      `${pkg.maxRequests >= 999 ? "Unlimited" : pkg.maxRequests} supplier contact unlocks`,
    pkg.audience === "BUYER" &&
      pkg.buyerCanSaveProducts &&
      pkg.buyerMaxSavedProducts != null &&
      `${pkg.buyerMaxSavedProducts >= 999 ? "Unlimited" : pkg.buyerMaxSavedProducts} saved products`,
  ].filter((item): item is string => Boolean(item));
  summaryList = Array.from(new Set([...summaryList, ...entitlementHighlights])).slice(0, 10);

  return (
    <Card
      className={`relative flex flex-col h-full transition-all duration-300 hover:shadow-lg rounded-2xl sm:rounded-3xl border overflow-hidden ${
        isRecommended
          ? "border-blue-500 ring-2 ring-blue-500/20 shadow-lg bg-gradient-to-b from-blue-500/5 via-card to-card"
          : pkg.isPopular
          ? "border-emerald-500/60 shadow-md shadow-emerald-500/10 bg-gradient-to-b from-emerald-500/5 via-card to-card"
          : "border-slate-200 dark:border-slate-800 hover:border-emerald-500/40 bg-card"
      }`}
    >
      {pkg.isPopular && !isRecommended && (
        <div className="absolute top-0 right-0">
          <div className="bg-gradient-to-l from-amber-500 to-amber-600 text-white text-[11px] font-medium px-3.5 py-1 rounded-bl-xl shadow-xs flex items-center gap-1">
            <Sparkles className="w-3 h-3" /> Most Popular
          </div>
        </div>
      )}
      {isRecommended && (
        <div className="absolute left-0 top-0 rounded-br-xl bg-blue-600 px-3.5 py-1 text-[11px] font-medium text-white shadow-xs">
          Recommended for your request
        </div>
      )}

      <CardHeader className="pt-6 pb-3 px-6">
        <CardTitle className="text-lg font-semibold tracking-tight text-foreground flex items-center justify-between gap-2 pr-10">
          {pkg.name}
        </CardTitle>
        <CardDescription className="text-xs text-muted-foreground line-clamp-2 mt-1">
          {pkg.description}
        </CardDescription>

        <div className="mt-4 flex flex-col gap-0.5">
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl sm:text-[1.75rem] font-semibold tracking-tight tabular-nums text-emerald-700 dark:text-emerald-400">
              {priceValue === 0
                ? "Free"
                : displayCurrency === "USD"
                  ? pkg.formattedUSD || `$${(pkg.priceUSD ?? Math.round((priceValue / 125) * 100) / 100).toFixed(2)} USD`
                  : pkg.formattedETB || `${(pkg.priceETB ?? priceValue).toLocaleString()} ETB`}
            </span>
            {priceValue > 0 && (
              <span className="text-xs text-muted-foreground">
                / Year
              </span>
            )}
          </div>
          {priceValue > 0 && (
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {displayCurrency === "USD"
                ? `(~${(pkg.priceETB ?? priceValue).toLocaleString()} ETB)`
                : `(~$${(pkg.priceUSD ?? Math.round((priceValue / 125) * 100) / 100).toFixed(2)} USD)`}
            </span>
          )}
        </div>
      </CardHeader>

      <CardContent className="flex-1 space-y-3.5 py-2 px-6">
        <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800/80 pt-3 flex items-center justify-between">
          <span>Key Highlights &amp; Benefits</span>
          <Badge variant="outline" className="text-[10px] px-2 py-0.5 font-medium">VAT Excl.</Badge>
        </div>

        <ul className="space-y-2">
          {summaryList.map((feat, idx) => (
            <li key={idx} className="flex items-start gap-2.5 text-xs">
              <div className="w-4 h-4 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                <Check className="w-3 h-3" />
              </div>
              <span className="leading-relaxed text-slate-600 dark:text-slate-300">{feat}</span>
            </li>
          ))}
        </ul>

        {/* View Full Package Details Button */}
        <Button
          variant="outline"
          size="sm"
          onClick={() => onInspectDetails(pkg)}
          className="w-full mt-2 text-xs font-semibold border-emerald-500/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 rounded-xl gap-1.5"
        >
          <Info className="w-3.5 h-3.5" /> View Full Details &amp; Requirements
        </Button>
      </CardContent>

      <CardFooter className="pt-3 pb-5 px-6 flex flex-col gap-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30">
        {isCurrentPlan || hasActivePlan || upgradeBlocked || purchaseBlockedReason ? (
          <div className="w-full py-2.5 px-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-center text-xs font-medium text-emerald-700 dark:text-emerald-400 flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-4 h-4 shrink-0" />{" "}
            {purchaseBlockedReason
              ? purchaseBlockedReason
              : upgradeBlocked
              ? "Not an upgrade from your current package"
              : isCurrentPlan
              ? "Current Membership Package"
              : `Covered by ${activePlanName || "Current Package"}`}
          </div>
        ) : (
          <>
            {isPendingPlan && (
              <div className="w-full rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-center text-xs font-medium text-amber-700 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                Approval pending. Pay online (ETB with Chapa or USD by card) to activate automatically.
              </div>
            )}
            {/* Chapa charges ETB and Stripe charges USD; the selected currency leads. */}
            {(displayCurrency === "USD" ? ["card", "arifpay", "chapa"] : ["arifpay", "chapa", "card"]).map((gateway, index) => {
              const primary = index === 0;
              const handler = gateway === "card" ? onPayWithCard : gateway === "arifpay" ? onPayWithArifpay : onPayWithChapa;
              if (!handler) return null;
              const amount = gateway === "card"
                ? pkg.formattedUSD || `$${(pkg.priceUSD ?? Math.round((priceValue / 125) * 100) / 100).toFixed(2)}`
                : pkg.formattedETB || `${(pkg.priceETB ?? priceValue).toLocaleString()} ETB`;
              const label = gateway === "card"
                ? `${isUpgrade ? "Upgrade" : "Pay"} in USD · Card`
                : `${isUpgrade ? "Upgrade" : "Pay"} in ETB · ${gateway === "arifpay" ? "ArifPay" : "Chapa"}`;
              return (
                <Button
                  key={gateway}
                  type="button"
                  variant={primary ? "default" : "outline"}
                  disabled={purchasing || loading}
                  onClick={() => handler(pkg)}
                  className={`w-full h-auto min-h-10 py-2.5 px-3 text-xs font-medium rounded-xl transition ${
                    primary
                      ? "bg-emerald-600 text-white hover:bg-emerald-500 shadow-xs"
                      : "border-emerald-600 text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950"
                  }`}
                >
                  {purchasing && primary ? (
                    <span className="flex items-center justify-center gap-2">Processing Payment…</span>
                  ) : (
                    <span className="flex w-full items-center justify-between gap-2">
                      <span>{label}</span>
                      <span className="tabular-nums opacity-90">{amount}</span>
                    </span>
                  )}
                </Button>
              );
            })}

            {!isPendingPlan && !isUpgrade && (
              <Button
                type="button"
                variant={onPayWithCard ? "outline" : "default"}
                disabled={loading}
                onClick={() => onRequestLeadCallback(pkg)}
                className={`w-full h-auto min-h-10 py-2 px-3 text-xs font-medium rounded-xl transition ${
                  !onPayWithCard && pkg.isPopular
                    ? "bg-emerald-600 hover:bg-emerald-500 text-white"
                    : ""
                }`}
              >
                <PhoneCall className="w-3.5 h-3.5 mr-1.5 text-emerald-600 dark:text-emerald-400" /> Contact Sales / Request Callback
              </Button>
            )}
          </>
        )}
      </CardFooter>
    </Card>
  );
}
