"use client";

import { Check, Sparkles, ShieldCheck, ArrowRight, PhoneCall, Info } from "lucide-react";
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
  durationDays: number;
  maxRequests: number;
  features: Record<string, unknown> | string[] | unknown;
  isPopular?: boolean;
}

interface PackageCardProps {
  pkg: PackageData;
  isCurrentPlan?: boolean;
  onSubscribe: (pkg: PackageData) => void;
  onRequestLeadCallback: (pkg: PackageData) => void;
  onInspectDetails: (pkg: PackageData) => void;
  loading?: boolean;
}

export function PackageCard({
  pkg,
  isCurrentPlan = false,
  onSubscribe,
  onRequestLeadCallback,
  onInspectDetails,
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

  return (
    <Card
      className={`relative flex flex-col h-full transition-all duration-300 hover:shadow-2xl rounded-3xl border overflow-hidden ${
        pkg.isPopular
          ? "border-primary shadow-xl shadow-primary/10 bg-gradient-to-b from-primary/5 via-background to-background"
          : "border-border hover:border-primary/40 bg-card"
      }`}
    >
      {pkg.isPopular && (
        <div className="absolute top-0 right-0">
          <div className="bg-gradient-to-l from-amber-500 to-amber-600 text-white text-xs font-bold px-4 py-1.5 rounded-bl-2xl shadow-sm flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5" /> Most Popular
          </div>
        </div>
      )}

      <CardHeader className="pt-8 pb-4">
        <CardTitle className="text-xl font-bold text-foreground flex items-center justify-between gap-2 pr-12">
          {pkg.name}
        </CardTitle>
        <CardDescription className="text-xs sm:text-sm text-muted-foreground line-clamp-2 mt-1">
          {pkg.description}
        </CardDescription>

        <div className="mt-5 flex items-baseline gap-1.5">
          <span className="text-3xl sm:text-4xl font-black tracking-tight text-primary">
            {priceValue === 0 ? "Free" : `${priceValue.toLocaleString()} ${pkg.currency}`}
          </span>
          {priceValue > 0 && (
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              / Year
            </span>
          )}
        </div>
      </CardHeader>

      <CardContent className="flex-1 space-y-4 py-2">
        <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground/80 border-t pt-4 flex items-center justify-between">
          <span>Key Highlights</span>
          <Badge variant="outline" className="text-[10px] px-2 py-0.5">VAT Excl.</Badge>
        </div>

        <ul className="space-y-2.5">
          {summaryList.map((feat, idx) => (
            <li key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm">
              <div className="w-4 h-4 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5 font-bold">
                <Check className="w-3 h-3" />
              </div>
              <span className="text-foreground/90 font-medium">{feat}</span>
            </li>
          ))}
        </ul>

        {/* View Full Package Details Button */}
        <Button
          variant="outline"
          size="sm"
          onClick={() => onInspectDetails(pkg)}
          className="w-full mt-2 text-xs font-semibold border-primary/30 text-primary hover:bg-primary/10 rounded-xl gap-1.5"
        >
          <Info className="w-3.5 h-3.5" /> View Full Package Details & Requirements
        </Button>
      </CardContent>

      <CardFooter className="pt-4 pb-6 flex flex-col gap-2 border-t bg-muted/20">
        <Button
          onClick={() => onSubscribe(pkg)}
          disabled={isCurrentPlan || loading}
          className={`w-full h-auto min-h-11 whitespace-normal text-center py-2.5 px-3 font-bold rounded-xl shadow-sm transition-all hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 ${
            pkg.isPopular
              ? "bg-primary hover:bg-primary/90 text-primary-foreground shadow-md"
              : "bg-secondary hover:bg-secondary/80 text-secondary-foreground"
          }`}
        >
          {isCurrentPlan ? (
            <span className="flex items-center justify-center gap-1.5 text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="w-4 h-4 shrink-0" /> Active Package
            </span>
          ) : (
            <span className="flex items-center justify-center gap-1.5 leading-tight">
              <span className="text-[13px] sm:text-sm">Select Package &amp; Contact Sales</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </span>
          )}
        </Button>

        <Button
          variant="ghost"
          size="sm"
          onClick={() => onRequestLeadCallback(pkg)}
          className="w-full text-xs text-muted-foreground hover:text-foreground gap-1"
        >
          <PhoneCall className="w-3.5 h-3.5" /> Contact Sales / Quick Lead
        </Button>
      </CardFooter>
    </Card>
  );
}
