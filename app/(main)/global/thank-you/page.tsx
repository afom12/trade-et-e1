"use client";

import { useEffect } from "react";
import Link from "next/link";
import { CheckCircle2, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function GlobalCheckoutThankYouPage() {
  useEffect(() => {
    localStorage.removeItem("cart");
    window.dispatchEvent(new Event("cartUpdated"));
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 px-4 pt-6 sm:pt-8 pb-20 dark:bg-slate-950">
      <div className="mx-auto max-w-xl rounded-3xl border border-slate-100 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30">
          <CheckCircle2 className="h-12 w-12 text-green-600 dark:text-green-400" />
        </div>
        <h1 className="mb-3 text-3xl font-black text-slate-900 dark:text-white">
          Payment Received
        </h1>
        <p className="mx-auto mb-8 max-w-md text-sm leading-6 text-slate-500 dark:text-slate-400">
          Your global marketplace order is being submitted to AliExpress. We will keep your payment and order records in TradeEthiopia.
        </p>
        <div className="flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/global/products">
            <Button className="h-12 rounded-xl bg-indigo-600 px-6 font-bold text-white hover:bg-indigo-700">
              <ShoppingBag className="h-4 w-4" />
              Continue Shopping
            </Button>
          </Link>
          <Link href="/dashboard">
            <Button variant="outline" className="h-12 rounded-xl px-6 font-bold">
              Go to Dashboard
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
