"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useEffect, useSyncExternalStore } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ArrowRight,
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
import { sellIntentHref } from "@/lib/sell-intent";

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
  // The Sell journey decides the next step: sign in first, the seller
  // dashboard for sellers, business details after payment, else marketplaces.
  const joinSellerHref = sellIntentHref("/");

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
                  {isLoggedIn ? "Start Selling" : "Join to Sell"}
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
      <section className="px-4 pt-5 sm:px-6 sm:pt-5 lg:hidden">
        <div className="relative overflow-hidden rounded-[26px] bg-[#0b2419] text-white shadow-[0_20px_40px_-18px_rgba(11,36,25,0.65)] ring-1 ring-inset ring-white/10 sm:rounded-[28px]">
          {/* Background slide images */}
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
                  className="object-cover object-[72%_center]"
                  priority={idx === 0}
                  unoptimized
                />
              </div>
            ))}
            {/*
              The photo stays clear at the top; a deep-green fade rises from the
              bottom (where the text sits) with a light wash on the left edge.
            */}
            <div className="absolute inset-0 z-10 bg-gradient-to-t from-[#0b2419] via-[#0b2419]/80 via-45% to-[#0b2419]/10" />
            <div className="absolute inset-0 z-10 bg-gradient-to-r from-[#0b2419]/55 via-transparent to-transparent" />
          </div>

          {/* Content: badge pinned to the top, headline and actions anchored to the bottom */}
          <div className="relative z-20 flex min-h-[292px] flex-col justify-between gap-8 p-5 pb-6 sm:min-h-[320px] sm:p-7">
            <span className="inline-flex w-fit items-center rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase leading-none tracking-[0.12em] text-[#b8f249] backdrop-blur-md">
              {slide.badges[1].label.replace(/\s+/g, " ")}
            </span>

            <div>
              <h2 className="max-w-[18rem] text-[26px] font-bold leading-[1.12] tracking-[-0.02em] text-white sm:max-w-md sm:text-[30px]">
                {slide.title}{" "}
                <span className="bg-gradient-to-r from-[#d4f98a] via-[#b8f249] to-[#6ee7b7] bg-clip-text text-transparent">
                  {slide.highlight}
                </span>
              </h2>
              <p className="mt-2.5 text-[13px] font-medium tracking-wide text-white/75 sm:text-[14px]">
                {slide.subtitle}
              </p>

              {/* Both buttons share one row and fill it; on very narrow phones they stack. */}
              <div className="mt-5 flex flex-wrap gap-2.5">
                <Link
                  href="/marketplace/b2b/products"
                  className="inline-flex h-11 flex-auto items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#b8f249] px-4 text-[13px] font-bold text-[#0b2419] shadow-[0_8px_20px_-8px_rgba(184,242,73,0.75)] transition-all hover:bg-[#c7fb5c] active:scale-95"
                >
                  Explore Marketplace
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href={joinSellerHref}
                  className="inline-flex h-11 flex-auto items-center justify-center whitespace-nowrap rounded-xl border border-white/25 bg-white/10 px-4 text-[13px] font-semibold text-white backdrop-blur-md transition-all hover:bg-white/20 active:scale-95"
                >
                  {isLoggedIn ? "Start Selling" : "Join to Sell"}
                </Link>
              </div>

              {/* Carousel Pagination Indicator Dots */}
              {heroSlides.length > 1 && (
                <div className="mt-4 flex items-center gap-1.5">
                  {heroSlides.map((_, i) => (
                    <span
                      key={i}
                      className={`h-1.5 rounded-full transition-all duration-300 ${i === currentSlide ? "w-5 bg-[#b8f249]" : "w-1.5 bg-white/50"
                        }`}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
