"use client";

import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const COMING_SOON_LANGUAGES = [
  { code: "am", label: "Amharic", native: "አማርኛ" },
  { code: "om", label: "Oromiffa", native: "Afaan Oromoo" },
  { code: "ti", label: "Tigrinya", native: "ትግርኛ" },
];

/**
 * No i18n library is wired up anywhere in the app — every string is English.
 * Rather than a dropdown that looks interactive but silently does nothing,
 * this shows English as the one active option and the rest as visibly
 * disabled, so it's honest about what's actually available today.
 */
export function LanguageSwitcher({ className }: { className?: string }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className={cn(
            "flex items-center gap-1 rounded-lg px-2 py-2 text-xs font-medium text-gray-600 hover:bg-gray-100 transition",
            className
          )}
        >
          <span aria-hidden>🇪🇹</span>
          <span>EN</span>
          <ChevronDown className="h-3.5 w-3.5" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52 rounded-xl">
        <DropdownMenuItem disabled className="cursor-default text-xs font-semibold">
          <Check className="h-3.5 w-3.5" />
          English (EN)
        </DropdownMenuItem>
        {COMING_SOON_LANGUAGES.map((lang) => (
          <DropdownMenuItem key={lang.code} disabled className="cursor-not-allowed justify-between text-xs font-medium">
            <span>
              {lang.label} ({lang.native})
            </span>
            <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-slate-500 dark:bg-slate-800 dark:text-slate-400">
              Soon
            </span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
