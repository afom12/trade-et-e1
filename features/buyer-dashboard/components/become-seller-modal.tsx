"use client";

import Link from "next/link";
import { ArrowRight, Globe2, MessageCircle, PackageCheck, Sparkles, Store, X } from "lucide-react";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
} from "@/components/ui/alert-dialog";

interface BecomeSellerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function BecomeSellerModal({ isOpen, onClose }: BecomeSellerModalProps) {
  return (
    <AlertDialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent className="max-w-md rounded-3xl border border-slate-200 bg-white p-0 shadow-2xl dark:border-slate-800 dark:bg-[#0b1120] overflow-hidden">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-slate-200 dark:bg-white/10 dark:text-slate-400 dark:hover:bg-white/20"
          aria-label="Close dialog"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="p-6 sm:p-7 space-y-5">
          <AlertDialogHeader className="space-y-2 text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 text-[11px] font-bold border border-emerald-200 dark:border-emerald-800">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              Supplier Onboarding
            </div>
            <AlertDialogTitle className="text-xl font-black tracking-tight text-slate-900 dark:text-white">
              Start Selling on TradeEthiopia
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Choose your business track to register your company and pick an approved seller package to start listing products and receiving quote requests from verified buyers.
            </AlertDialogDescription>
          </AlertDialogHeader>

          {/* Tracks Selection */}
          <div className="space-y-2.5">
            <Link
              href="/onboarding/international-b2b?callbackUrl=/mydashboard/seller/post-product"
              onClick={onClose}
              className="group flex items-center justify-between rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50/70 to-teal-50/40 p-4 transition-all hover:border-emerald-400 hover:shadow-md dark:border-emerald-900/50 dark:bg-emerald-950/20"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm dark:bg-emerald-500">
                  <Globe2 className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">International B2B Export</p>
                    <span className="rounded-full bg-emerald-100 px-2 py-0.2 text-[9px] font-bold text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300">Global</span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">Export worldwide, USD contracts & container leads</p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-emerald-600 shrink-0 transition-transform group-hover:translate-x-1" />
            </Link>

            <Link
              href="/onboarding/local-ecommerce?callbackUrl=/mydashboard/seller/post-product?tab=local"
              onClick={onClose}
              className="group flex items-center justify-between rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50/70 to-indigo-50/40 p-4 transition-all hover:border-blue-400 hover:shadow-md dark:border-blue-900/50 dark:bg-blue-950/20"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm dark:bg-blue-500">
                  <Store className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">Local B2B Wholesale</p>
                    <span className="rounded-full bg-blue-100 px-2 py-0.2 text-[9px] font-bold text-blue-800 dark:bg-blue-900/50 dark:text-blue-300">Domestic</span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">Wholesale & retail inside Ethiopia in Birr</p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-blue-600 shrink-0 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>

          {/* Seller Packages Link */}
          <Link
            href="/packages?audience=SELLER"
            onClick={onClose}
            className="flex items-center justify-between rounded-2xl border border-amber-200 bg-amber-50/60 p-3.5 text-xs font-bold text-amber-900 transition hover:bg-amber-100/70 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-300"
          >
            <div className="flex items-center gap-2.5">
              <PackageCheck className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <span>Explore Seller Packages & Pricing</span>
            </div>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>

          {/* WhatsApp Assistance */}
          <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
            <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center">
              Need onboarding help or customized enterprise sourcing?
            </p>
            <a
              href="https://wa.me/251904944444?text=Hello%20TradeEthiopia%2C%20I%27d%20like%20to%20become%20a%20seller."
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 flex items-center justify-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-500/20 dark:text-emerald-400"
            >
              <MessageCircle className="h-3.5 w-3.5" /> Chat with Onboarding Team on WhatsApp
            </a>
          </div>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
