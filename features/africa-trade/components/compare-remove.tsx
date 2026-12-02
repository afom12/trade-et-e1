"use client";

import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { clearCompare, removeFromCompare } from "../lib/browser-store";

/** Removes a product from the comparison (browser list + URL). */
export function CompareRemoveButton({ itemKey, nextHref, title }: { itemKey: string; nextHref: string; title: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => {
        removeFromCompare(itemKey);
        router.replace(nextHref);
      }}
      aria-label={`Remove ${title} from comparison`}
      className="absolute right-2 top-2 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-slate-600 shadow hover:text-slate-900"
    >
      <X className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}

export function CompareClearButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => {
        clearCompare();
        router.push("/marketplace/africa/products");
      }}
      className="text-xs font-bold text-slate-500 hover:text-slate-900"
    >
      Clear comparison
    </button>
  );
}
