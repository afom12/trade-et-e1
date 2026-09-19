"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Mail,
  Send,
  ShieldCheck,
  Lock,
  CheckCircle2,
  ExternalLink,
  Loader2,
} from "lucide-react";

export function MarketplaceFooter() {
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "subscribed" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = newsletterEmail.trim();
    if (!cleanEmail) return;

    setStatus("submitting");
    setErrorMessage("");

    try {
      const res = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setStatus("error");
        setErrorMessage(data.error || "Failed to subscribe. Please try again.");
        return;
      }

      setStatus("subscribed");
      setNewsletterEmail("");
    } catch {
      setStatus("error");
      setErrorMessage("Network error occurred. Please try again.");
    }
  };

  return (
    <footer className="bg-[#071710] text-slate-300 font-sans border-t border-emerald-950/80">
      
      {/* 1. NEWSLETTER & TRADE INTELLIGENCE SUBSCRIPTION BAR */}
      <div className="border-b border-emerald-900/50 py-10 bg-[#040e0a]">
        <div className="mx-auto max-w-[1600px] px-6 lg:px-10 flex flex-col lg:flex-row items-center justify-between gap-6">
          <div className="space-y-1 text-center lg:text-left">
            <h3 className="text-lg font-black text-white flex items-center justify-center lg:justify-start gap-2">
              <Mail className="w-5 h-5 text-teal-400" />
              Subscribe to TradeEthiopia Market Intelligence &amp; Factory Deals
            </h3>
            <p className="text-xs text-slate-400">
              Get weekly B2B export prices, tariff updates, and verified supplier drops straight to your inbox.
            </p>
          </div>

          <form onSubmit={handleSubscribe} className="flex items-center gap-2 w-full max-w-md">
            <div className="relative w-full">
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => {
                  setNewsletterEmail(e.target.value);
                  if (status === "error") setStatus("idle");
                }}
                disabled={status === "submitting"}
                placeholder="Enter your business email address..."
                className="w-full h-11 pl-4 pr-10 rounded-full border border-emerald-800/60 bg-emerald-950/40 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-teal-500 transition-all disabled:opacity-60"
              />
              <Mail className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            </div>
            <button
              type="submit"
              disabled={status === "submitting"}
              className={`h-11 px-6 rounded-full text-white text-xs font-extrabold transition-all flex items-center gap-1.5 shrink-0 shadow-md active:scale-95 disabled:opacity-75 ${
                status === "subscribed"
                  ? "bg-emerald-600 hover:bg-emerald-500"
                  : "bg-[#0d9488] hover:bg-[#0f766e]"
              }`}
            >
              {status === "submitting" ? (
                <>
                  <span>Subscribing...</span>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                </>
              ) : status === "subscribed" ? (
                <>
                  <span>Subscribed</span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-white" />
                </>
              ) : (
                <>
                  <span>Subscribe</span>
                  <Send className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </form>
        </div>
        {status === "subscribed" && (
          <div className="mx-auto max-w-[1600px] px-6 lg:px-10 pt-3">
            <p className="text-center text-xs font-extrabold text-teal-400 flex items-center justify-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-teal-400 inline shrink-0" />
              <span>Subscribed! Thank you for subscribing. You will receive our next market intelligence digest.</span>
            </p>
          </div>
        )}
        {status === "error" && errorMessage && (
          <div className="mx-auto max-w-[1600px] px-6 lg:px-10 pt-3">
            <p className="text-center text-xs font-semibold text-rose-400">
              ✕ {errorMessage}
            </p>
          </div>
        )}
      </div>

      {/* 2. MAIN 5-COLUMN FOOTER LINKS GRID */}
      <div className="mx-auto max-w-[1600px] px-6 lg:px-10 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
          
          {/* Column 1: Brand & Overview */}
          <div className="space-y-4 lg:col-span-1">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-[#0d9488] flex items-center justify-center text-white font-black text-xl shadow-lg">
                T
              </div>
              <div>
                <span className="text-lg font-black text-white tracking-tight block leading-none">
                  TradeEthiopia
                </span>
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-teal-400">
                  Global & B2B Trade System
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
              Connecting Ethiopian exporters and global buyers with verified suppliers, integrated logistics, and Trade Assurance Protection.
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-2">
              <span className="px-2.5 py-1 rounded-full bg-emerald-950 text-teal-300 text-[10px] font-extrabold border border-teal-800/40 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-teal-400" /> SSL Encrypted
              </span>
              <span className="px-2.5 py-1 rounded-full bg-emerald-950 text-teal-300 text-[10px] font-extrabold border border-teal-800/40 flex items-center gap-1">
                <Lock className="w-3 h-3 text-teal-400" /> Buyer Protected
              </span>
            </div>
          </div>

          {/* Column 2: B2B Sourcing Hub */}
          <div className="space-y-3">
            <h4 className="text-xs font-black text-white uppercase tracking-widest border-b border-emerald-900/50 pb-2">
              B2B Sourcing Hub
            </h4>
            <ul className="space-y-2 text-xs text-slate-400 font-medium">
              <li>
                <Link href="/marketplace/b2b/products" className="hover:text-teal-300 transition-colors">
                  B2B Wholesale Directory
                </Link>
              </li>
              <li>
                <Link href="/marketplace/africa/products" className="hover:text-teal-300 transition-colors">
                  Pan-African Product Catalog
                </Link>
              </li>
              <li>
                <Link href="/suppliers" className="hover:text-teal-300 transition-colors">
                  Verified Exporters & Suppliers
                </Link>
              </li>
              <li>
                <Link href="/commercial-policy" className="hover:text-teal-300 transition-colors">
                  Trade Assurance & Protection
                </Link>
              </li>
              <li>
                <Link href="/consultancy" className="hover:text-teal-300 transition-colors">
                  Trade & Business Consultancy
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Logistics & Sister Platforms */}
          <div className="space-y-3">
            <h4 className="text-xs font-black text-white uppercase tracking-widest border-b border-emerald-900/50 pb-2">
              Logistics & Sister Hubs
            </h4>
            <ul className="space-y-2 text-xs text-slate-400 font-medium">
              <li>
                <a
                  href="https://tesbinn.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-teal-300 transition-colors inline-flex items-center gap-1"
                >
                  <span>Tesbinn Logistics & Training</span>
                  <ExternalLink className="w-3 h-3 text-slate-500" />
                </a>
              </li>
              <li>
                <a
                  href="https://www.tradextv.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-teal-300 transition-colors inline-flex items-center gap-1"
                >
                  <span>TradEx TV & Media</span>
                  <ExternalLink className="w-3 h-3 text-slate-500" />
                </a>
              </li>
              <li>
                <a
                  href="https://ethiointernationalexpo.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-teal-300 transition-colors inline-flex items-center gap-1"
                >
                  <span>Ethio International Expo 2026</span>
                  <ExternalLink className="w-3 h-3 text-slate-500" />
                </a>
              </li>
              <li>
                <a
                  href="https://www.shebalandtour.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-teal-300 transition-colors inline-flex items-center gap-1"
                >
                  <span>ShebaLand Business Travel</span>
                  <ExternalLink className="w-3 h-3 text-slate-500" />
                </a>
              </li>
              <li>
                <a
                  href="https://www.bunatalecoffee.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-teal-300 transition-colors inline-flex items-center gap-1"
                >
                  <span>BunaTale Specialty Coffee</span>
                  <ExternalLink className="w-3 h-3 text-slate-500" />
                </a>
              </li>
            </ul>
          </div>

          {/* Column 4: Group Ecosystem */}
          <div className="space-y-3">
            <h4 className="text-xs font-black text-white uppercase tracking-widest border-b border-emerald-900/50 pb-2">
              Group Ecosystem
            </h4>
            <ul className="space-y-2 text-xs text-slate-400 font-medium">
              <li>
                <Link href="/marketplace/africa/products" className="hover:text-teal-300 transition-colors">
                  Africa AfCFTA Hub
                </Link>
              </li>
              <li>
                <Link href="/global/products" className="hover:text-teal-300 transition-colors">
                  Global Trade Marketplace
                </Link>
              </li>
              <li>
                <Link href="/marketplace/local/products" className="hover:text-teal-300 transition-colors">
                  Local Ethiopian Directory
                </Link>
              </li>
              <li>
                <a
                  href="https://enisra.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-teal-300 transition-colors inline-flex items-center gap-1"
                >
                  <span>Enisra Jobs & Labor Network</span>
                  <ExternalLink className="w-3 h-3 text-slate-500" />
                </a>
              </li>
              <li>
                <Link href="/packages" className="hover:text-teal-300 transition-colors">
                  Supplier Packages & Plans
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 5: Support & Governance */}
          <div className="space-y-3">
            <h4 className="text-xs font-black text-white uppercase tracking-widest border-b border-emerald-900/50 pb-2">
              Support & Compliance
            </h4>
            <ul className="space-y-2 text-xs text-slate-400 font-medium">
              <li>
                <a
                  href="https://wa.me/251904944444"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-teal-300 transition-colors inline-flex items-center gap-1"
                >
                  <span>24/7 Buyer Support (WhatsApp)</span>
                  <ExternalLink className="w-3 h-3 text-slate-500" />
                </a>
              </li>
              <li>
                <Link href="/commercial-policy" className="hover:text-teal-300 transition-colors">
                  Commercial Policy & Rules
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-teal-300 transition-colors">
                  Terms of Cross-Border Trade
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-teal-300 transition-colors">
                  Privacy & Data Governance
                </Link>
              </li>
            </ul>
          </div>

        </div>
      </div>

      {/* 3. BOTTOM COPYRIGHT & PAYMENT BADGES BAR */}
      <div className="border-t border-emerald-950 py-6 bg-[#040e0a]">
        <div className="mx-auto max-w-[1600px] px-6 lg:px-10 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} TradeEthiopia Systems & Group Ecosystem. All Rights Reserved.</p>
          
          {/* Payment & Settlement Badges */}
          <div className="flex flex-wrap items-center gap-3 text-slate-400 text-[11px] font-bold">
            <span>Supported Settlement & Payments:</span>
            <span className="text-white bg-slate-800/80 px-2 py-0.5 rounded-md">Telebirr</span>
            <span className="text-white bg-slate-800/80 px-2 py-0.5 rounded-md">CBE Birr</span>
            <span className="text-white bg-slate-800/80 px-2 py-0.5 rounded-md">Chapa</span>
            <span className="text-white bg-slate-800/80 px-2 py-0.5 rounded-md">Stripe</span>
            <span className="text-teal-300 bg-teal-950 px-2 py-0.5 rounded-md border border-teal-800/50">Letter of Credit (L/C)</span>
          </div>
        </div>
      </div>

    </footer>
  );
}
