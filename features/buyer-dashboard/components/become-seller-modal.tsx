"use client";

import Link from "next/link";
import { Building2, Globe2, MessageCircle, Rocket, Store, X } from "lucide-react";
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
      <AlertDialogContent className="max-w-md rounded-2xl border border-slate-200 bg-white p-0 shadow-2xl dark:border-white/10 dark:bg-[#0b1120]">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-slate-200 dark:bg-white/10 dark:text-slate-400 dark:hover:bg-white/20"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="p-6 sm:p-7">
          <AlertDialogHeader className="space-y-2 text-left">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-green-600 text-white shadow-lg shadow-emerald-500/25">
              <Rocket className="h-6 w-6" />
            </div>
            <AlertDialogTitle className="text-xl font-extrabold tracking-tight text-[#0f172a] dark:text-white">
              Upgrade to a Seller Account
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm leading-relaxed text-[#64748b] dark:text-slate-400">
              Your account is currently a Buyer account. To list and sell products, you&apos;ll need to register
              your business — it only takes a few minutes and our team reviews every application.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="mt-5 space-y-2.5">
            <Link
              href="/onboarding/international-b2b?callbackUrl=/mydashboard/international-b2b/post-product?tab=local"
              className="group flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 transition hover:border-emerald-300 hover:bg-emerald-50 dark:border-emerald-900/50 dark:bg-emerald-950/20"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm dark:bg-emerald-500/15 dark:text-emerald-400">
                  <Globe2 className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-bold text-[#0f172a] dark:text-white">International B2B</p>
                  <p className="text-xs text-[#64748b] dark:text-slate-400">Export & import worldwide</p>
                </div>
              </div>
            </Link>

            <Link
              href="/onboarding/local-ecommerce?callbackUrl=/mydashboard/international-b2b/post-product?tab=local"
              className="group flex items-center justify-between rounded-xl border border-blue-200 bg-blue-50/60 p-3.5 transition hover:border-blue-300 hover:bg-blue-50 dark:border-blue-900/50 dark:bg-blue-950/20"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-blue-600 shadow-sm dark:bg-blue-500/15 dark:text-blue-400">
                  <Store className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-bold text-[#0f172a] dark:text-white">Local B2B</p>
                  <p className="text-xs text-[#64748b] dark:text-slate-400">Domestic wholesale & bulk goods</p>
                </div>
              </div>
            </Link>
          </div>

          <div className="mt-5 flex items-center gap-2 border-t border-slate-100 pt-4 dark:border-white/10">
            <Building2 className="h-3.5 w-3.5 shrink-0 text-[#94a3b8]" />
            <p className="text-xs text-[#94a3b8] dark:text-slate-500">
              Not sure which track fits your business? Talk to our team first.
            </p>
          </div>
          <a
            href="https://wa.me/251904944444?text=Hello%20TradeEthiopia%2C%20I%27d%20like%20to%20become%20a%20seller."
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2.5 flex items-center justify-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-500/20 dark:text-emerald-400"
          >
            <MessageCircle className="h-3.5 w-3.5" /> Chat with an Agent on WhatsApp
          </a>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
