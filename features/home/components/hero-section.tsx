"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useEffect, useSyncExternalStore } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Lock,
  Globe,
  Headphones,
  Play,
  Package,
  MapPin,
  Building2,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";

const heroSlides = [
  {
    title: "Ethiopia's All-in-One",
    highlight: "Digital Trade Ecosystem",
    subtitle: "Buy. Sell. Connect. Learn. Grow.",
    backgroundImage: "/images/hero-images/global-market-bg.avif",
    badges: [
      { icon: ShieldCheck, label: "Verified\nBusinesses" },
      { icon: Lock, label: "Secure Trade\nAssurance" },
      { icon: Headphones, label: "AI Support\n& Call Center" },
      { icon: Globe, label: "Local, Africa &\nGlobal Markets" },
    ],
  },
];

const tradeLinks = [
  {
    icon: Building2,
    title: "B2B Wholesale Market",
    subtitle: "Wholesale & Factory RFQs",
    href: "/marketplace/b2b/products",
  },
  {
    icon: Package,
    title: "Local Products",
    subtitle: "Made in Ethiopia",
    href: "/marketplace/local/products",
  },
  {
    icon: Globe,
    title: "Africa Marketplace",
    subtitle: "Connect with Africa",
    href: "/marketplace/africa/products",
  },
  {
    icon: MapPin,
    title: "Global Marketplace",
    subtitle: "Access Worldwide Products",
    href: "/global/products",
  },
];

const subscribeToHydration = () => () => {};

export function HeroSection() {
  const { data: session } = authClient.useSession();
  const hasHydrated = useSyncExternalStore(
    subscribeToHydration,
    () => true,
    () => false,
  );
  const [currentSlide, setCurrentSlide] = useState(0);
  const slide = heroSlides[currentSlide];

  // The auth client may restore a cached session before React hydrates, while
  // the server-rendered client boundary has no browser session. Keep the first
  // client render identical to SSR, then reveal the authenticated destination.
  const isLoggedIn = hasHydrated && Boolean(session?.user);
  const joinSellerHref = isLoggedIn
    ? "/mydashboard"
    : "/sign-in?callbackUrl=%2Fonboarding%2Finternational-b2b";

  // Auto-play sliding carousel every 7 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev === heroSlides.length - 1 ? 0 : prev + 1));
    }, 7000);
    return () => clearInterval(timer);
  }, []);

  return (
    <>
      {/* ══════════════════════════════════════════════ */}
      {/*              DESKTOP HERO LAYOUT               */}
      {/* ══════════════════════════════════════════════ */}
      {/* ══════════════════════════════════════════════ */}
      {/*              DESKTOP HERO LAYOUT               */}
      {/* ══════════════════════════════════════════════ */}
      <section className="relative overflow-hidden bg-[#030d1e] min-h-[477px] lg:min-h-[527px] hidden lg:flex items-center">
        {/* Background images with Ken Burns zoom & crossfade transition */}
        <div className="absolute inset-0 z-0">
          {heroSlides.map((s, idx) => (
            <div
              key={s.backgroundImage}
              className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${idx === currentSlide ? "opacity-100" : "opacity-0"
                }`}
            >
              <div className={`w-full h-full relative ${idx === currentSlide ? "animate-ken-burns" : ""}`}>
                <Image
                  src={s.backgroundImage}
                  alt="Africa trade network background"
                  fill
                  className="object-cover object-center"
                  priority={idx === 0}
                  unoptimized
                />
              </div>
            </div>
          ))}
          {/* Transparent left-to-right fading gradient overlay - Faded out for maximum background image visibility */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#030d1e]/75 via-[#030d1e]/30 to-transparent/10 z-10" />
        </div>

        {/* Futuristic Floating Particles / Glow Bubbles */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden z-5">
          <div className="absolute top-[10%] left-[25%] w-72 h-72 rounded-full bg-blue-500/10 blur-[100px] animate-drift-slow" />
          <div className="absolute bottom-[10%] right-[30%] w-96 h-96 rounded-full bg-green-500/10 blur-[120px] animate-drift-slower" />
        </div>

        <div className="relative z-10 mx-auto w-full max-w-[1500px] px-4 py-14 sm:px-6 lg:px-10 lg:py-16">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between lg:gap-8">
            {/* Left content */}
            <div className="flex-1 max-w-2xl">
              <div className="transition-all duration-700 ease-out transform translate-y-0 opacity-100">
                <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold text-white leading-tight drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)]">
                  {slide.title}
                  <br />
                  <span className="bg-gradient-to-r from-green-400 via-emerald-400 to-teal-300 bg-clip-text text-transparent drop-shadow-md">
                    {slide.highlight}
                  </span>
                </h1>
                <p className="mt-2 text-sm sm:text-base font-semibold text-green-300/90 tracking-wide uppercase drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)]">
                  {slide.subtitle}
                </p>
              </div>

              {/* Trust badges with glassmorphic tag containers */}
              <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
                {slide.badges.map((badge, bidx) => (
                  <div
                    key={badge.label}
                    className="flex items-start gap-2 p-2 rounded-xl bg-white/10 border border-white/20 backdrop-blur-md shadow-lg transition hover:bg-white/20 duration-300"
                    style={{ animationDelay: `${bidx * 150}ms` }}
                  >
                    <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-[#1a6b3c]/30 border border-[#1a6b3c]/50">
                      <badge.icon className="h-4 w-4 text-green-400" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-semibold text-white leading-tight whitespace-pre-line drop-shadow-xs">
                        {badge.label}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* CTA buttons with high-end hover effects and shimmers */}
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  href="/marketplace/b2b/products"
                  className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#f37920] to-[#e06a10] px-6 py-3 text-xs font-semibold text-white shadow-[0_4px_14px_rgba(243,121,32,0.4)] transition duration-300 hover:shadow-[0_6px_20px_rgba(243,121,32,0.6)] hover:scale-[1.03] active:scale-95 animate-shimmer"
                >
                  Explore Marketplace
                </Link>
                <Link
                  href={joinSellerHref}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/40 bg-white/15 px-6 py-3 text-xs font-semibold text-white shadow-lg backdrop-blur-md transition duration-300 hover:bg-white hover:text-[#0c244b] hover:border-white hover:scale-[1.03] active:scale-95"
                >
                  {isLoggedIn ? "Seller Dashboard" : "Join to Sell"}
                </Link>
              </div>
            </div>

            {/* Right: Glassmorphic Trade Across Borders card */}
            <div className="mt-6 w-full max-w-xs lg:mt-0 lg:w-[310px] lg:flex-shrink-0 hidden lg:block">
              <div className="rounded-xl overflow-hidden shadow-2xl border border-white/20 glassmorphism-dark">
                <div className="bg-[#1a6b3c]/85 backdrop-blur-md px-5 py-3 border-b border-white/10">
                  <h3 className="text-xs font-semibold text-white text-center tracking-widest uppercase">
                    Trade Across Borders
                  </h3>
                </div>
                <div className="divide-y divide-white/5">
                  {tradeLinks.map((link) => (
                    <Link
                      key={link.title}
                      href={link.href}
                      className="flex items-center gap-3 px-5 py-3.5 transition-all duration-300 hover:bg-[#1a6b3c]/50 hover:translate-x-1"
                    >
                      <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-[#1a6b3c]/20 border border-[#1a6b3c]/30">
                        <link.icon className="h-3.5 w-3.5 text-green-400" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-white leading-tight">
                          {link.title}
                        </p>
                        <p className="text-[10px] text-white/50 mt-0.5">{link.subtitle}</p>
                      </div>
                    </Link>
                  ))}
                </div>
                <Link
                  href="/how-it-works"
                  className="flex items-center justify-center gap-2 border-t border-white/5 px-5 py-3 text-xs font-medium text-white transition-colors duration-300 hover:bg-[#1a6b3c]/55 bg-white/5 hover:text-green-400"
                >
                  <Play className="h-3.5 w-3.5 fill-current text-green-400" />
                  How It Works
                </Link>
              </div>
            </div>
          </div>

          {/* Slide navigation dots + arrows */}
          {heroSlides.length > 1 && (
            <div className="mt-6 flex items-center justify-between lg:justify-start lg:gap-4">
              <button
                onClick={() =>
                  setCurrentSlide((p) =>
                    p === 0 ? heroSlides.length - 1 : p - 1
                  )
                }
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 border border-white/10 text-white transition hover:bg-white/20 hover:scale-105 active:scale-95 duration-200"
                aria-label="Previous slide"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <div className="flex gap-2">
                {heroSlides.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setCurrentSlide(i)}
                    className={`h-1.5 rounded-full transition-all duration-300 ${i === currentSlide
                        ? "w-6 bg-green-400"
                        : "w-1.5 bg-white/30 hover:bg-white/60"
                      }`}
                    aria-label={`Go to slide ${i + 1}`}
                  />
                ))}
              </div>

              <button
                onClick={() =>
                  setCurrentSlide((p) =>
                    p === heroSlides.length - 1 ? 0 : p + 1
                  )
                }
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 border border-white/10 text-white transition hover:bg-white/20 hover:scale-105 active:scale-95 duration-200"
                aria-label="Next slide"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* ══════════════════════════════════════════════ */}
      {/*               MOBILE HERO LAYOUT               */}
      {/* ══════════════════════════════════════════════ */}
      <section className="bg-[#f4f6f8] p-3 lg:hidden">
        <div className="relative rounded-2xl overflow-hidden bg-[#051329] text-white p-5 shadow-lg border border-slate-800/80 min-h-[195px]">

          {/* Background Slide images */}
          <div className="absolute inset-0 z-0">
            {heroSlides.map((s, idx) => (
              <div
                key={`mobile-${s.backgroundImage}`}
                className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${idx === currentSlide ? "opacity-100" : "opacity-0"
                  }`}
              >
                <Image
                  src={s.backgroundImage}
                  alt="Africa trade network background"
                  fill
                  className="object-cover object-right sm:object-center"
                  priority={idx === 0}
                  unoptimized
                />
              </div>
            ))}
            {/* Lightened mobile shadow overlay so trade map image shines through */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#051329]/75 via-[#051329]/35 to-transparent/10 z-10" />
          </div>

          {/* Content Block */}
          <div className="relative z-20 space-y-2.5 max-w-full sm:max-w-[75%]">
            <div className="space-y-0.5">
              <h2 className="text-lg sm:text-xl font-bold leading-tight tracking-tight text-white">
                {slide.title}
                <br />
                {slide.highlight}
              </h2>
              <p className="text-xs sm:text-sm font-semibold text-[#16a34a] leading-tight">
                {slide.subtitle}
              </p>
            </div>

            <p className="text-[9.5px] sm:text-[10.5px] text-slate-300 leading-relaxed font-medium">
              Connect with verified buyers, sellers and businesses across Ethiopia and beyond.
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Link
                href="/marketplace/b2b/products"
                className="px-3.5 py-1.5 rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white text-[11px] font-semibold whitespace-nowrap shadow-md active:scale-95 transition-all"
              >
                Explore Marketplace
              </Link>
              <Link
                href={joinSellerHref}
                className="px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/35 text-white text-[11px] font-semibold whitespace-nowrap backdrop-blur-xs active:scale-95 transition-all"
              >
                {isLoggedIn ? "Seller Dashboard" : "Join to Sell"}
              </Link>
            </div>
          </div>

          {/* Carousel Pagination Indicator Dots (Centered at bottom) */}
          {heroSlides.length > 1 && (
            <div className="relative z-20 flex items-center justify-center gap-1.5 pt-3.5">
              {heroSlides.map((_, i) => (
                <span
                  key={i}
                  className={`h-1.5 rounded-full transition-all duration-300 ${i === currentSlide ? "w-5 bg-[#2563eb]" : "w-1.5 bg-white/60"
                    }`}
                />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
