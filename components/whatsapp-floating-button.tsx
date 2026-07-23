"use client";

import { useState } from "react";
import { MessageCircle, X, PhoneCall, Sparkles } from "lucide-react";

export function WhatsAppFloatingButton() {
  const [showTooltip, setShowTooltip] = useState(true);
  const phoneNumber = "251904944444";
  const defaultMessage = encodeURIComponent(
    "Hello TradeEthiopia Sourcing Desk, I would like to inquire about a product/package service."
  );
  const whatsappUrl = `https://wa.me/${phoneNumber}?text=${defaultMessage}`;

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-2 group">
      {/* Expanded Friendly Tooltip Bubble */}
      {showTooltip && (
        <div className="relative bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 text-xs shadow-2xl rounded-2xl p-3.5 border border-emerald-500/30 max-w-xs animate-in fade-in slide-in-from-bottom-2 duration-300">
          <button
            onClick={() => setShowTooltip(false)}
            className="absolute -top-2 -left-2 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-600 dark:text-slate-200 rounded-full p-1 transition"
            aria-label="Close tooltip"
          >
            <X className="w-3 h-3" />
          </button>
          <div className="flex items-center gap-2 font-bold text-emerald-600 dark:text-emerald-400 mb-1">
            <Sparkles className="w-3.5 h-3.5" /> Need Instant Sourcing Help?
          </div>
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            Chat directly with our Trade Desk on WhatsApp for fast product quotes and package assistance.
          </p>
          <div className="mt-2 text-[10px] font-extrabold text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
            <PhoneCall className="w-3 h-3" /> +251 904 944 444
          </div>
        </div>
      )}

      {/* Floating Action Button */}
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="relative flex items-center justify-center w-14 h-14 rounded-full bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-600 hover:to-green-700 text-white shadow-2xl hover:scale-110 active:scale-95 transition-all duration-300 ring-4 ring-emerald-500/20"
        aria-label="Chat on WhatsApp"
      >
        <MessageCircle className="w-7 h-7 fill-white/20" />
        
        {/* Pulsing online status indicator */}
        <span className="absolute top-0 right-0 flex h-4 w-4">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-4 w-4 bg-emerald-500 border-2 border-white dark:border-slate-900"></span>
        </span>
      </a>
    </div>
  );
}
