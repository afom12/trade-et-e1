"use client";

import { Check, Sparkles, ShieldCheck, PhoneCall, ArrowRight, UserCheck, FileCheck, Award, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
} from "@/components/ui/alert-dialog";
import { PackageData } from "./package-card";

interface PackageDetailModalProps {
  pkg: PackageData | null;
  isOpen: boolean;
  onClose: () => void;
  onSubscribe: (pkg: PackageData) => void;
  onRequestLeadCallback: (pkg: PackageData) => void;
  isCurrentPlan?: boolean;
}

export function PackageDetailModal({
  pkg,
  isOpen,
  onClose,
  onSubscribe,
  onRequestLeadCallback,
  isCurrentPlan = false,
}: PackageDetailModalProps) {
  if (!pkg) return null;

  const priceValue = typeof pkg.price === "number" ? pkg.price : parseFloat(String(pkg.price));
  const rawFeatures = pkg.features as Record<string, unknown> | string[] | undefined;

  let whatsIncluded: string[] = [];
  let brandingTools: string[] = [];
  let bonusSupport: string[] = [];
  let whoItsFor: string[] = [];
  let requirements: string[] = [];

  if (rawFeatures && typeof rawFeatures === "object" && !Array.isArray(rawFeatures)) {
    whatsIncluded = (rawFeatures.whatsIncluded as string[]) || [];
    brandingTools = (rawFeatures.brandingTools as string[]) || [];
    bonusSupport = (rawFeatures.bonusSupport as string[]) || [];
    whoItsFor = (rawFeatures.whoItsFor as string[]) || [];
    requirements = (rawFeatures.requirements as string[]) || [];
  } else if (Array.isArray(rawFeatures)) {
    whatsIncluded = rawFeatures;
  }

  return (
    <AlertDialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto bg-background/95 backdrop-blur-xl border border-primary/20 shadow-2xl rounded-2xl p-6 sm:p-8 space-y-6">
        <AlertDialogHeader className="space-y-3 border-b pb-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <Badge variant="secondary" className="px-3 py-1 bg-primary/10 text-primary border-primary/20 gap-1 text-xs">
              <ShieldCheck className="w-3.5 h-3.5" /> TradeEthiopia B2B Package
            </Badge>
            {pkg.isPopular && (
              <Badge className="bg-amber-500 text-white font-semibold gap-1 text-xs">
                <Sparkles className="w-3 h-3" /> Most Popular
              </Badge>
            )}
          </div>
          <AlertDialogTitle className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            {pkg.name}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-sm text-muted-foreground">
            {pkg.description}
          </AlertDialogDescription>

          <div className="pt-2 flex items-baseline gap-2">
            <span className="text-3xl font-black text-primary">
              {priceValue.toLocaleString()} {pkg.currency}
            </span>
            <span className="text-xs text-muted-foreground font-medium">
              / Year (VAT excluded)
            </span>
          </div>
        </AlertDialogHeader>

        <div className="space-y-6 text-sm">
          {/* What's Included */}
          {whatsIncluded.length > 0 && (
            <div className="space-y-2.5">
              <h4 className="font-bold text-foreground text-sm uppercase tracking-wider flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-500" /> What&apos;s Included
              </h4>
              <ul className="grid grid-cols-1 gap-2 bg-muted/30 p-4 rounded-xl border border-border/50">
                {whatsIncluded.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-xs sm:text-sm text-foreground/90">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0 mt-2" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Branding & Marketing Tools */}
          {brandingTools.length > 0 && (
            <div className="space-y-2.5">
              <h4 className="font-bold text-foreground text-sm uppercase tracking-wider flex items-center gap-2">
                <Layers className="w-4 h-4 text-amber-500" /> Branding & Digital Marketing Tools
              </h4>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-amber-500/5 p-4 rounded-xl border border-amber-500/20">
                {brandingTools.map((item, idx) => (
                  <li key={idx} className="flex items-center gap-2 text-xs font-medium text-foreground">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Bonus Support */}
          {bonusSupport.length > 0 && (
            <div className="space-y-2.5">
              <h4 className="font-bold text-foreground text-sm uppercase tracking-wider flex items-center gap-2">
                <Award className="w-4 h-4 text-purple-500" /> Bonus Benefits & Services
              </h4>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-purple-500/5 p-4 rounded-xl border border-purple-500/20">
                {bonusSupport.map((item, idx) => (
                  <li key={idx} className="flex items-center gap-2 text-xs font-semibold text-purple-700 dark:text-purple-300">
                    <Award className="w-3.5 h-3.5 shrink-0 text-purple-500" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Who it's for */}
          {whoItsFor.length > 0 && (
            <div className="space-y-2.5">
              <h4 className="font-bold text-foreground text-sm uppercase tracking-wider flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-blue-500" /> Who It&apos;s For
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {whoItsFor.map((item, idx) => (
                  <Badge key={idx} variant="outline" className="bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/30 text-xs px-2.5 py-1">
                    {item}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Requirements */}
          {requirements.length > 0 && (
            <div className="space-y-2.5">
              <h4 className="font-bold text-foreground text-sm uppercase tracking-wider flex items-center gap-2">
                <FileCheck className="w-4 h-4 text-slate-500" /> Package Requirements
              </h4>
              <ul className="space-y-1.5 text-xs text-muted-foreground bg-muted/40 p-3 rounded-xl">
                {requirements.map((item, idx) => (
                  <li key={idx} className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <AlertDialogFooter className="pt-4 border-t flex flex-col sm:flex-row gap-2">
          <Button type="button" variant="outline" onClick={onClose} className="w-full sm:w-auto">
            Close
          </Button>

          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              onClose();
              onRequestLeadCallback(pkg);
            }}
            className="w-full sm:w-auto gap-1.5"
          >
            <PhoneCall className="w-4 h-4" /> Speak to Sales
          </Button>

          <Button
            type="button"
            onClick={() => {
              onClose();
              onSubscribe(pkg);
            }}
            disabled={isCurrentPlan}
            className="w-full sm:w-auto bg-primary text-primary-foreground font-semibold px-6 gap-2"
          >
            {isCurrentPlan ? "Current Package" : "Select Package & Contact Sales"} <ArrowRight className="w-4 h-4" />
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
