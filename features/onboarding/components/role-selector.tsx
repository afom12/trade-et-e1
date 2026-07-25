"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ShoppingCart,
  Building2,
  ArrowRight,
  Loader2,
  Check,
  Star,
  Users,
  Lock,
  Zap,
  Briefcase,
} from "lucide-react";

type RoleOption = "BUYER" | "SUPPLIER";

const BUYER_FEATURES = [
  "Browse millions of verified products",
  "Escrow-protected payments",
  "Track orders in real-time",
  "Access local, Africa & global markets",
];

const SUPPLIER_FEATURES = [
  "List products on B2B & local marketplace",
  "Receive verified buyer inquiries (RFQs)",
  "Company verification & trust badge",
  "Export across Ethiopia, Africa & beyond",
];

export default function RoleSelector() {
  const router = useRouter();
  const [hovered, setHovered] = useState<RoleOption | null>(null);
  const [selected, setSelected] = useState<RoleOption | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleRoleSelect(role: RoleOption) {
    if (loading) return;
    setSelected(role);
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/user/select-role", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "Failed to save your selection.");
      }

      if (role === "BUYER") {
        router.push("/");
        router.refresh();
      } else {
        router.refresh();
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An error occurred.");
      setLoading(false);
      setSelected(null);
    }
  }

  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#f2fbf7] via-[#f8fafc] to-[#e6f7f0] px-4 py-8 dark:from-[#06140e] dark:via-[#09111e] dark:to-[#051712] sm:px-6 lg:px-8">
      
      {/* ── Background Vector Art & Pattern Overlays ── */}
      
      {/* Top-Right Dot Grid */}
      <div 
        className="pointer-events-none absolute right-4 top-4 h-48 w-48 opacity-25 dark:opacity-10 sm:right-12 sm:top-8 sm:h-64 sm:w-64"
        style={{
          backgroundImage: `radial-gradient(#94a3b8 1.5px, transparent 1.5px)`,
          backgroundSize: "16px 16px",
        }}
      />

      {/* Top-Left Soft Emerald Gradient Blob */}
      <div className="pointer-events-none absolute -left-20 -top-20 h-96 w-96 rounded-full bg-gradient-to-br from-[#a7f3d0]/40 to-[#6ee7b7]/20 blur-3xl dark:from-[#064e3b]/30 dark:to-[#047857]/20" />

      {/* Bottom-Right Soft Cyan/Green Gradient Blob */}
      <div className="pointer-events-none absolute -bottom-20 -right-20 h-96 w-96 rounded-full bg-gradient-to-tl from-[#6ee7b7]/30 to-[#34d399]/20 blur-3xl dark:from-[#064e3b]/30 dark:to-[#022c22]/20" />

      {/* Bottom-Left Organic Leaf Vector Overlay */}
      <div className="pointer-events-none absolute bottom-0 left-0 h-64 w-64 opacity-20 dark:opacity-10 sm:h-96 sm:w-96">
        <svg viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-full w-full">
          <path d="M-50 450 C 50 300, 100 150, -50 50 C 150 100, 300 250, -50 450 Z" fill="url(#leaf-grad1)" />
          <path d="M-100 400 C 10 250, 150 200, 50 50 C 200 150, 250 300, -100 400 Z" fill="url(#leaf-grad2)" />
          <defs>
            <linearGradient id="leaf-grad1" x1="0" y1="0" x2="300" y2="450" gradientUnits="userSpaceOnUse">
              <stop stopColor="#10b981" stopOpacity="0.8" />
              <stop offset="1" stopColor="#059669" stopOpacity="0.2" />
            </linearGradient>
            <linearGradient id="leaf-grad2" x1="0" y1="0" x2="250" y2="400" gradientUnits="userSpaceOnUse">
              <stop stopColor="#34d399" stopOpacity="0.6" />
              <stop offset="1" stopColor="#10b981" stopOpacity="0.1" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {/* ── Main Container ── */}
      <div className="relative z-10 w-full max-w-5xl">
        
        {/* ── Header Section ── */}
        <div className="mb-6 text-center sm:mb-8">
          
          {/* Success Pill Badge */}
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#a7f3d0] bg-white px-4 py-1.5 shadow-sm dark:border-emerald-800/50 dark:bg-[#0c1e17]">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#10b981] text-white">
              <Check className="h-3 w-3 stroke-[3]" />
            </span>
            <span className="text-xs font-bold tracking-tight text-[#047857] dark:text-emerald-400">
              Account Successfully Created
            </span>
          </div>

          {/* Heading */}
          <h1 className="text-3xl font-extrabold tracking-tight text-[#0c1a30] dark:text-white sm:text-4xl lg:text-5xl">
            How will you use{" "}
            <span className="text-[#059669] dark:text-[#34d399]">TradeEthiopia?</span>
          </h1>

          {/* Subtitle */}
          <p className="mx-auto mt-2 max-w-md text-xs font-medium text-slate-500 dark:text-slate-400 sm:text-sm">
            Choose your role to personalise your dashboard.<br />
            You can always switch later in settings.
          </p>
        </div>

        {/* ── Cards Grid ── */}
        <div className="grid gap-6 md:grid-cols-2">

          {/* ── CARD 1: I'M A BUYER ── */}
          <div
            onClick={() => handleRoleSelect("BUYER")}
            onMouseEnter={() => setHovered("BUYER")}
            onMouseLeave={() => setHovered(null)}
            className={`group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-[28px] border-2 bg-white p-6 shadow-lg transition-all duration-300 dark:bg-[#0a1813] sm:p-8 ${
              selected === "BUYER" || hovered === "BUYER"
                ? "border-[#10b981] shadow-emerald-500/15 -translate-y-1"
                : "border-[#d1fae5] hover:border-[#10b981] dark:border-emerald-950"
            } ${loading && selected !== "BUYER" ? "opacity-50" : ""}`}
          >
            {/* Background Watermark Illustration (Shopping Cart + Globe + Boxes) */}
            <div className="pointer-events-none absolute -right-6 top-8 h-64 w-64 opacity-25 transition-opacity duration-300 group-hover:opacity-40">
              <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-full w-full">
                {/* Globe lines */}
                <circle cx="120" cy="80" r="60" stroke="#10b981" strokeWidth="1" strokeDasharray="3 3" opacity="0.6" />
                <ellipse cx="120" cy="80" rx="60" ry="24" stroke="#10b981" strokeWidth="1" opacity="0.5" />
                <ellipse cx="120" cy="80" rx="24" ry="60" stroke="#10b981" strokeWidth="1" opacity="0.5" />
                {/* Cart Art */}
                <path d="M80 120 L95 120 L110 70 L160 70 L150 100 L105 100" stroke="#10b981" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="110" cy="112" r="6" fill="#10b981" />
                <circle cx="145" cy="112" r="6" fill="#10b981" />
                {/* Packages */}
                <rect x="60" y="110" width="25" height="25" rx="3" fill="#a7f3d0" opacity="0.7" />
                <rect x="75" y="120" width="20" height="20" rx="2" fill="#34d399" opacity="0.8" />
              </svg>
            </div>

            <div>
              {/* Top Badge */}
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#059669] px-3 py-1 text-xs font-bold text-white shadow-xs">
                  <Star className="h-3 w-3 fill-white" />
                  Most Popular
                </span>
              </div>

              {/* Main Icon */}
              <div className="mt-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e6f4ea] text-[#059669] dark:bg-emerald-950/60 dark:text-emerald-400">
                <ShoppingCart className="h-7 w-7" />
              </div>

              {/* Title & Subtitle */}
              <h2 className="mt-4 text-2xl font-black tracking-tight text-[#0c1a30] dark:text-white">
                I&apos;m a Buyer
              </h2>
              <p className="mt-1.5 text-xs font-medium leading-relaxed text-slate-500 dark:text-slate-400 sm:text-sm">
                Browse & purchase products from verified Ethiopian sellers and global suppliers.
              </p>

              {/* Checkmark List */}
              <ul className="mt-6 space-y-3">
                {BUYER_FEATURES.map((text) => (
                  <li key={text} className="flex items-center gap-3 text-xs font-semibold text-slate-700 dark:text-slate-200 sm:text-sm">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#059669] text-white">
                      <Check className="h-3 w-3 stroke-[3]" />
                    </span>
                    {text}
                  </li>
                ))}
              </ul>
            </div>

            {/* CTA Button */}
            <div className="mt-8">
              <button
                type="button"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#059669] to-[#10b981] py-3.5 px-6 text-sm font-extrabold text-white shadow-md shadow-emerald-600/25 transition-all duration-300 hover:shadow-lg hover:shadow-emerald-600/35 hover:brightness-105 active:scale-[0.98]"
              >
                {loading && selected === "BUYER" ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Setting up...
                  </>
                ) : (
                  <>
                    Continue as Buyer
                    <ArrowRight className="h-4 w-4 stroke-[2.5]" />
                  </>
                )}
              </button>
            </div>
          </div>

          {/* ── CARD 2: I'M A SUPPLIER ── */}
          <div
            onClick={() => handleRoleSelect("SUPPLIER")}
            onMouseEnter={() => setHovered("SUPPLIER")}
            onMouseLeave={() => setHovered(null)}
            className={`group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-[28px] border-2 bg-white p-6 shadow-lg transition-all duration-300 dark:bg-[#1a120b] sm:p-8 ${
              selected === "SUPPLIER" || hovered === "SUPPLIER"
                ? "border-[#f97316] shadow-orange-500/15 -translate-y-1"
                : "border-[#ffedd5] hover:border-[#f97316] dark:border-amber-950"
            } ${loading && selected !== "SUPPLIER" ? "opacity-50" : ""}`}
          >
            {/* Background Watermark Illustration (Globe + Airplane + Cargo Containers) */}
            <div className="pointer-events-none absolute -right-6 top-8 h-64 w-64 opacity-25 transition-opacity duration-300 group-hover:opacity-40">
              <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-full w-full">
                {/* Globe lines */}
                <circle cx="120" cy="80" r="60" stroke="#f97316" strokeWidth="1" strokeDasharray="3 3" opacity="0.6" />
                <ellipse cx="120" cy="80" rx="60" ry="24" stroke="#f97316" strokeWidth="1" opacity="0.5" />
                {/* Flight Path & Plane */}
                <path d="M50 100 Q 100 40, 150 70" stroke="#f97316" strokeWidth="1.5" strokeDasharray="4 4" opacity="0.7" />
                <path d="M145 65 L155 70 L148 78 L146 72 Z" fill="#f97316" />
                {/* Shipping Containers Stack */}
                <rect x="100" y="110" width="50" height="20" rx="2" fill="#fed7aa" opacity="0.8" stroke="#f97316" strokeWidth="1" />
                <rect x="110" y="90" width="45" height="20" rx="2" fill="#fdba74" opacity="0.9" stroke="#f97316" strokeWidth="1" />
                <rect x="80" y="125" width="40" height="18" rx="2" fill="#f97316" opacity="0.6" />
              </svg>
            </div>

            <div>
              {/* Top Badge */}
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fef3c7] px-3 py-1 text-xs font-bold text-[#d97706] shadow-xs dark:bg-amber-950/70 dark:text-amber-300">
                  <Briefcase className="h-3 w-3" />
                  For Businesses
                </span>
              </div>

              {/* Main Icon */}
              <div className="mt-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#ffedd5] text-[#f97316] dark:bg-amber-950/60 dark:text-amber-400">
                <Building2 className="h-7 w-7" />
              </div>

              {/* Title & Subtitle */}
              <h2 className="mt-4 text-2xl font-black tracking-tight text-[#0c1a30] dark:text-white">
                I&apos;m a Supplier
              </h2>
              <p className="mt-1.5 text-xs font-medium leading-relaxed text-slate-500 dark:text-slate-400 sm:text-sm">
                List products, receive bulk inquiries, and grow your business across Ethiopia and beyond.
              </p>

              {/* Checkmark List */}
              <ul className="mt-6 space-y-3">
                {SUPPLIER_FEATURES.map((text) => (
                  <li key={text} className="flex items-center gap-3 text-xs font-semibold text-slate-700 dark:text-slate-200 sm:text-sm">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#ea580c] text-white">
                      <Check className="h-3 w-3 stroke-[3]" />
                    </span>
                    {text}
                  </li>
                ))}
              </ul>
            </div>

            {/* CTA Button */}
            <div className="mt-8">
              <button
                type="button"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#f97316] to-[#ea580c] py-3.5 px-6 text-sm font-extrabold text-white shadow-md shadow-orange-600/25 transition-all duration-300 hover:shadow-lg hover:shadow-orange-600/35 hover:brightness-105 active:scale-[0.98]"
              >
                {loading && selected === "SUPPLIER" ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Setting up...
                  </>
                ) : (
                  <>
                    Register My Business
                    <ArrowRight className="h-4 w-4 stroke-[2.5]" />
                  </>
                )}
              </button>
            </div>
          </div>

        </div>

        {/* ── Error Message ── */}
        {error && (
          <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-center text-xs font-semibold text-red-600 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400">
            {error}
          </div>
        )}

        {/* ── Bottom Trust / Stats Bar ── */}
        <div className="mt-8 rounded-2xl border border-slate-200/80 bg-white/70 py-4 px-4 shadow-xs backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0c1820]/70 sm:py-5 sm:px-6">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-2">
            
            {/* Stat 1 */}
            <div className="flex items-center justify-center gap-3 sm:border-r sm:border-slate-200 sm:dark:border-slate-800 sm:pr-2">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-[#059669] dark:bg-emerald-950 dark:text-emerald-400">
                <Users className="h-4 w-4" />
              </div>
              <div className="text-left">
                <p className="text-xs font-black text-[#0c1a30] dark:text-white sm:text-sm">50,000+</p>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">registered users</p>
              </div>
            </div>

            {/* Stat 2 */}
            <div className="flex items-center justify-center gap-3 sm:border-r sm:border-slate-200 sm:dark:border-slate-800 sm:pr-2">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-[#d97706] dark:bg-amber-950 dark:text-amber-400">
                <Star className="h-4 w-4 fill-amber-500 text-amber-500" />
              </div>
              <div className="text-left">
                <p className="text-xs font-black text-[#0c1a30] dark:text-white sm:text-sm">Trusted</p>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">B2B platform</p>
              </div>
            </div>

            {/* Stat 3 */}
            <div className="flex items-center justify-center gap-3 sm:border-r sm:border-slate-200 sm:dark:border-slate-800 sm:pr-2">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-100 text-[#0d9488] dark:bg-teal-950 dark:text-teal-400">
                <Lock className="h-4 w-4" />
              </div>
              <div className="text-left">
                <p className="text-xs font-black text-[#0c1a30] dark:text-white sm:text-sm">Secure</p>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">escrow payments</p>
              </div>
            </div>

            {/* Stat 4 */}
            <div className="flex items-center justify-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-green-100 text-[#16a34a] dark:bg-green-950 dark:text-green-400">
                <Zap className="h-4 w-4 fill-green-500 text-green-500" />
              </div>
              <div className="text-left">
                <p className="text-xs font-black text-[#0c1a30] dark:text-white sm:text-sm">Free</p>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">to get started</p>
              </div>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}
