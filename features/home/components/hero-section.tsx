"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useEffect } from "react";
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
} from "lucide-react";

const heroSlides = [
  {
    title: "Ethiopia's All-in-One",
    highlight: "Digital Trade Ecosystem",
    subtitle: "Buy. Sell. Connect. Learn. Grow.",
    backgroundImage: "/images/hero-slide-1.png",
    badges: [
      { icon: ShieldCheck, label: "Verified\nBusinesses" },
      { icon: Lock, label: "Secure Trade\nAssurance" },
      { icon: Headphones, label: "AI Support\n& Call Center" },
      { icon: Globe, label: "Local, Africa &\nGlobal Markets" },
    ],
  },
  {
    title: "Global Logistics & Trade",
    highlight: "Seamless Cargo Connectivity",
    subtitle: "Air, Sea, and Land Transport Solutions.",
    backgroundImage: "/images/hero-slide-2.jpg",
    badges: [
      { icon: ShieldCheck, label: "Global Shipping\nNetwork" },
      { icon: Lock, label: "Escrow Payment\nProtection" },
      { icon: Headphones, label: "24/7 Dedicated\nSupport" },
      { icon: Globe, label: "Air & Sea Cargo\nTracking" },
    ],
  },
  {
    title: "Digital Trade Network",
    highlight: "Empowering Local Commerce",
    subtitle: "Connect with certified regional suppliers.",
    backgroundImage: "/images/hero-africa-map.png",
    badges: [
      { icon: ShieldCheck, label: "100% Certified\nGoods" },
      { icon: Lock, label: "Verified Buyer\nChecks" },
      { icon: Headphones, label: "Direct Support\n& Customs" },
      { icon: Globe, label: "Regional Trade\nAgreements" },
    ],
  },
];

const tradeLinks = [
  {
    icon: Package,
    title: "Local Products",
    subtitle: "Made in Ethiopia",
    href: "/marketplace/local",
  },
  {
    icon: Globe,
    title: "Africa Marketplace",
    subtitle: "Connect with Africa",
    href: "/marketplace/africa",
  },
  {
    icon: MapPin,
    title: "Global Marketplace",
    subtitle: "Access Worldwide Products",
    href: "/marketplace/global",
  },
];

export function HeroSection() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const slide = heroSlides[currentSlide];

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
      <section className="relative overflow-hidden bg-[#030d1e] min-h-[477px] lg:min-h-[527px] hidden lg:flex items-center">
        {/* Background images with Ken Burns zoom & crossfade transition */}
        <div className="absolute inset-0 z-0">
          {heroSlides.map((s, idx) => (
            <div
              key={s.backgroundImage}
              className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                idx === currentSlide ? "opacity-85" : "opacity-0"
              }`}
            >
              <div className={`w-full h-full relative ${idx === currentSlide ? "animate-ken-burns" : ""}`}>
                <Image
                  src={s.backgroundImage}
                  alt="Africa trade network background"
                  fill
                  className="object-cover object-center"
                  priority={idx === 0}
                />
              </div>
            </div>
          ))}
          {/* Adjusted transparent left-to-right fading gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/20 to-transparent z-10" />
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
                <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold text-white leading-tight drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]">
                  {slide.title}
                  <br />
                  <span className="bg-gradient-to-r from-green-400 via-emerald-400 to-teal-300 bg-clip-text text-transparent drop-shadow-md">
                    {slide.highlight}
                  </span>
                </h1>
                <p className="mt-2 text-sm sm:text-base font-semibold text-green-300/90 tracking-wide uppercase drop-shadow-[0_1px_4px_rgba(0,0,0,0.5)]">
                  {slide.subtitle}
                </p>
              </div>

              {/* Trust badges with glassmorphic tag containers */}
              <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
                {slide.badges.map((badge, bidx) => (
                  <div
                    key={badge.label}
                    className="flex items-start gap-2 p-2 rounded-xl bg-white/5 border border-white/10 backdrop-blur-md shadow-lg transition hover:bg-white/10 duration-300"
                    style={{ animationDelay: `${bidx * 150}ms` }}
                  >
                    <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-[#1a6b3c]/20 border border-[#1a6b3c]/40">
                      <badge.icon className="h-4 w-4 text-green-400" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-bold text-white leading-tight whitespace-pre-line">
                        {badge.label}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* CTA buttons with high-end hover effects and shimmers */}
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  href="/marketplace"
                  className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#f37920] to-[#e06a10] px-6 py-3 text-xs font-bold text-white shadow-[0_4px_14px_rgba(243,121,32,0.4)] transition duration-300 hover:shadow-[0_6px_20px_rgba(243,121,32,0.6)] hover:scale-[1.03] active:scale-95 animate-shimmer"
                >
                  Explore Marketplace
                </Link>
                <Link
                  href="/onboarding/local-ecommerce"
                  className="inline-flex items-center gap-2 rounded-lg border border-white/30 bg-white/10 px-6 py-3 text-xs font-bold text-white shadow-lg backdrop-blur-md transition duration-300 hover:bg-white hover:text-[#0c244b] hover:border-white hover:scale-[1.03] active:scale-95"
                >
                  Join as Seller
                </Link>
              </div>
            </div>

            {/* Right: Glassmorphic Trade Across Borders card */}
            <div className="mt-6 w-full max-w-xs lg:mt-0 lg:w-[310px] lg:flex-shrink-0 hidden lg:block">
              <div className="rounded-xl overflow-hidden shadow-2xl border border-white/20 glassmorphism-dark">
                <div className="bg-[#1a6b3c]/85 backdrop-blur-md px-5 py-3 border-b border-white/10">
                  <h3 className="text-xs font-extrabold text-white text-center tracking-widest uppercase">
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
                        <p className="text-xs font-bold text-white leading-tight">
                          {link.title}
                        </p>
                        <p className="text-[10px] text-white/50 mt-0.5">{link.subtitle}</p>
                      </div>
                    </Link>
                  ))}
                </div>
                <Link
                  href="/how-it-works"
                  className="flex items-center justify-center gap-2 border-t border-white/5 px-5 py-3 text-xs font-bold text-white transition-colors duration-300 hover:bg-[#1a6b3c]/55 bg-white/5 hover:text-green-400"
                >
                  <Play className="h-3.5 w-3.5 fill-current text-green-400" />
                  How It Works
                </Link>
              </div>
            </div>
          </div>

          {/* Slide navigation dots + arrows */}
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
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    i === currentSlide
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
        </div>
      </section>

      {/* ══════════════════════════════════════════════ */}
      {/*               MOBILE HERO LAYOUT               */}
      {/* ══════════════════════════════════════════════ */}
      <section className="bg-white px-3 py-1.5 lg:hidden">
        <div className="relative rounded-2xl bg-[#030d1e] overflow-hidden min-h-[250px] p-3 flex flex-col justify-between shadow-lg border border-white/5">
          
          {/* Background Slide images constrained to rounded-xl container */}
          <div className="absolute inset-0 z-0">
            {heroSlides.map((s, idx) => (
              <div
                key={`mobile-${s.backgroundImage}`}
                className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                  idx === currentSlide ? "opacity-85" : "opacity-0"
                }`}
              >
                <Image
                  src={s.backgroundImage}
                  alt="Africa trade network background"
                  fill
                  className="object-cover object-right"
                  priority={idx === 0}
                />
              </div>
            ))}
            {/* Soft transparent left-to-right fade overlay */}
            <div className="absolute inset-0 bg-gradient-to-r from-black/95 via-black/35 to-transparent z-10" />
          </div>

          {/* Content Block (Z-Index 15 to sit on top of background) */}
          <div className="relative z-15 flex-1 flex flex-col justify-between py-1">
            
            {/* Header Text */}
            <div className="max-w-[62%] space-y-1">
              <h1 className="text-[14px] font-extrabold text-white leading-tight">
                {slide.title} <span className="text-green-400">{slide.highlight}</span>
              </h1>
              <p className="text-[9px] font-bold text-white/80">
                {slide.subtitle}
              </p>
            </div>

            {/* Buttons & Dots Block */}
            <div className="space-y-3 mt-4 w-full">
              {/* Two Side-by-Side CTA Buttons */}
              <div className="flex items-center gap-2.5">
                <Link
                  href="/marketplace"
                  className="flex-1 py-2 rounded-lg bg-[#16a34a] hover:bg-[#15803d] flex items-center justify-center text-[10px] font-extrabold text-white shadow active:scale-95 transition"
                >
                  Explore Marketplace
                </Link>
                <Link
                  href="/onboarding/local-ecommerce"
                  className="flex-1 py-2 rounded-lg border border-white/40 bg-transparent hover:bg-white/10 flex items-center justify-center text-[10px] font-extrabold text-white transition active:scale-95"
                >
                  Join as Seller
                </Link>
              </div>

              {/* Carousel Dot Indicators */}
              <div className="flex justify-center gap-1.5 pb-0.5">
                {heroSlides.map((_, i) => (
                  <span
                    key={i}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      i === currentSlide ? "bg-white w-4" : "bg-white/35 w-1.5"
                    }`}
                  />
                ))}
              </div>
            </div>

          </div>

        </div>
      </section>
    </>
  );
}
