"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ShieldCheck,
  SlidersHorizontal,
  Zap,
  Headphones,
  Play,
  X,
  ArrowRight,
  Sparkles,
  Layers,
  Cpu,
  Clock,
  Zap as PowerIcon,
  Globe,
  Award,
  CheckCircle2,
  TrendingUp,
  BookOpen,
} from "lucide-react";
import { isAppwriteImage } from "@/lib/image-delivery";

interface PromotionSlide {
  id: string;
  badge: string;
  badgeBg: string;
  title: string;
  highlightText: string;
  subtitle: string;
  image: string;
  videoUrl: string;
  shortNavTitle: string;
  features: { icon: React.ElementType; label: string }[];
  specs: { icon: React.ElementType; label: string; sub: string }[];
  priceTag: string;
  priceSub: string;
  ctaText: string;
  ctaHref: string;
}

interface RawPromotion {
  id: string;
  badge: string | null;
  badgeBg: string | null;
  title: string;
  highlightText: string | null;
  subtitle: string | null;
  image: string;
  videoUrl: string;
  shortNavTitle: string | null;
  featuresJson: unknown;
  specsJson: unknown;
  priceTag: string | null;
  priceSub: string | null;
  ctaText: string | null;
  ctaHref: string | null;
}

const ICON_MAP: Record<string, React.ElementType> = {
  ShieldCheck,
  SlidersHorizontal,
  Zap,
  Headphones,
  Globe,
  Award,
  CheckCircle2,
  TrendingUp,
  BookOpen,
  Layers,
  Cpu,
  Clock,
  PowerIcon,
};

function resolveIcon(iconName: unknown): React.ElementType {
  if (typeof iconName === "string" && ICON_MAP[iconName]) {
    return ICON_MAP[iconName];
  }
  return ShieldCheck;
}

function formatPromotions(items: RawPromotion[]): PromotionSlide[] {
  return items.map((item) => {
    const rawFeatures = Array.isArray(item.featuresJson) ? item.featuresJson : [];
    const rawSpecs = Array.isArray(item.specsJson) ? item.specsJson : [];

    return {
      id: item.id,
      badge: item.badge || "FEATURED PROMOTION",
      badgeBg: item.badgeBg || "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
      title: item.title,
      highlightText: item.highlightText || "",
      subtitle: item.subtitle || "",
      image: item.image,
      videoUrl: item.videoUrl,
      shortNavTitle: item.shortNavTitle || item.title.slice(0, 20),
      features: rawFeatures.map((feature: { icon?: unknown; label?: string }) => ({
        icon: resolveIcon(feature.icon),
        label: feature.label || "Feature",
      })),
      specs: rawSpecs.map((spec: { icon?: unknown; label?: string; sub?: string }) => ({
        icon: resolveIcon(spec.icon),
        label: spec.label || "Spec",
        sub: spec.sub || "",
      })),
      priceTag: item.priceTag || "",
      priceSub: item.priceSub || "",
      ctaText: item.ctaText || "Explore Catalog",
      ctaHref: item.ctaHref || "/marketplace/b2b/products",
    };
  });
}

export function PromotionsShowcaseSection({
  initialPromotions = [],
}: {
  initialPromotions?: RawPromotion[];
}) {
  const promoSlides = formatPromotions(initialPromotions);
  const loading = false;
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [activeVideoUrl, setActiveVideoUrl] = useState<string | null>(null);
  const [activeVideoTitle, setActiveVideoTitle] = useState<string>("");

  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  // Handle Autoplay & Unmute Fallback for HTML5 Video
  useEffect(() => {
    if (!activeVideoUrl || !videoRef.current) return;

    const video = videoRef.current;
    let cancelled = false;

    const isCurrentVideo = () => !cancelled && videoRef.current === video;
    const isExpectedCancellation = (error: unknown) =>
      error instanceof DOMException && error.name === "AbortError";

    const startPlayback = async () => {
      video.currentTime = 0;
      try {
        await video.play();
        if (!isCurrentVideo()) return;
        setIsPlaying(true);
        setIsMuted(video.muted);
      } catch (error) {
        if (!isCurrentVideo() || isExpectedCancellation(error)) return;

        // Browsers commonly require muted playback until the user interacts.
        video.muted = true;
        setIsMuted(true);
        try {
          await video.play();
          if (isCurrentVideo()) setIsPlaying(true);
        } catch (mutedError) {
          if (!isExpectedCancellation(mutedError) && isCurrentVideo()) {
            setIsPlaying(false);
          }
        }
      }
    };

    void startPlayback();
    return () => {
      cancelled = true;
      video.pause();
    };
  }, [activeVideoUrl]);

  const playVideoWithSound = async () => {
    const video = videoRef.current;
    if (!video) return;

    video.muted = false;
    setIsMuted(false);
    try {
      await video.play();
      if (videoRef.current === video) setIsPlaying(true);
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError") && videoRef.current === video) {
        setIsPlaying(false);
      }
    }
  };

  const slide = promoSlides[currentSlide];

  // Auto-play sliding carousel every 6 seconds (pauses on hover)
  useEffect(() => {
    if (isHovered || promoSlides.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev >= promoSlides.length - 1 ? 0 : prev + 1));
    }, 6000);
    return () => clearInterval(timer);
  }, [isHovered, promoSlides.length]);

  const handleOpenVideo = (url: string, title: string) => {
    setActiveVideoUrl(url);
    setActiveVideoTitle(title);
  };

  if (loading || promoSlides.length === 0 || !slide) {
    return null;
  }

  return (
    <section
      className="relative w-full min-w-0"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="relative flex min-h-0 items-center overflow-hidden rounded-[24px] bg-[#141d17] shadow-[0_16px_32px_-16px_rgba(20,29,23,0.6)] sm:shadow-sm sm:min-h-[300px] sm:rounded-[26px] lg:min-h-[310px]">
        <div className="absolute inset-0 z-0">
          {promoSlides.map((s, idx) => {
            const isActive = idx === currentSlide;
            return (
              <div
                key={s.id}
                className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${isActive ? "opacity-100" : "opacity-0 pointer-events-none"
                  }`}
              >
                <Image
                  src={s.image}
                  alt={s.title}
                  fill
                  className="object-cover object-center sm:object-right"
                  sizes="(max-width: 1500px) 100vw, 1500px"
                  unoptimized={isAppwriteImage(s.image)}
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#141d17] via-[#141d17]/85 via-40% to-transparent z-10" />
              </div>
            );
          })}
        </div>

        <div className="relative z-20 my-auto grid w-full grid-cols-1 items-center gap-5 px-5 pb-10 pt-6 sm:px-8 sm:py-7 sm:pb-10 lg:grid-cols-12 lg:px-12">
          <div className="lg:col-span-6 space-y-3 max-w-xl">
            <div>
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-semibold text-[10px] uppercase tracking-[0.12em] border ${slide.badgeBg}`}>
                <Sparkles className="h-3 w-3 text-amber-400" />
                {slide.badge}
              </span>
            </div>

            <h2 className="text-[20px] sm:text-2xl lg:text-3xl font-bold text-white tracking-tight leading-snug">
              {slide.title}{" "}
              <span className="text-[#b8f249]">
                {slide.highlightText}
              </span>
            </h2>

            <p className="line-clamp-2 text-[12.5px] sm:line-clamp-3 sm:text-sm text-slate-300 font-normal leading-relaxed">
              {slide.subtitle}
            </p>

            <div className="hidden grid-cols-2 gap-2 pt-1 sm:grid">
              {slide.features.map((feat) => {
                const Icon = feat.icon;
                return (
                  <div key={feat.label} className="flex items-center gap-2 text-slate-200">
                    <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#b8f249]/15 text-[#b8f249] border border-[#b8f249]/25">
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                    <span className="text-[11px] sm:text-xs font-medium text-slate-200">{feat.label}</span>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => handleOpenVideo(slide.videoUrl, slide.title)}
                className="inline-flex items-center gap-2 px-4 py-2.5 sm:px-3.5 sm:py-2 rounded-xl sm:rounded-[11px] bg-[#b8f249] hover:bg-[#c7fb5c] text-[#141d17] font-bold text-[12.5px] sm:text-xs shadow-md transition-all cursor-pointer active:scale-95"
              >
                Watch Now <Play className="h-3.5 w-3.5 fill-current" />
              </button>

              <Link
                href={slide.ctaHref}
                className="inline-flex items-center gap-1.5 px-2 py-2 text-slate-200 hover:text-white font-semibold text-[12.5px] sm:text-xs transition-colors"
              >
                {slide.ctaText} <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="hidden lg:col-span-3 lg:flex items-center justify-center">
            <button
              type="button"
              onClick={() => handleOpenVideo(slide.videoUrl, slide.title)}
              className="group relative flex flex-col items-center justify-center gap-2 transition-transform duration-300 hover:scale-105 cursor-pointer"
              aria-label="Play promotional video demo"
            >
              <div className="relative flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-full bg-slate-950/60 border-2 border-[#b8f249]/50 backdrop-blur-md shadow-2xl group-hover:border-[#b8f249] group-hover:bg-slate-950/80 transition-all">
                <span className="absolute inset-0 rounded-full bg-[#b8f249]/20 animate-ping opacity-75" />
                <span className="relative flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full bg-white text-[#0d7a45] shadow-inner group-hover:scale-110 transition-transform">
                  <Play className="h-6 w-6 sm:h-7 sm:w-7 fill-current translate-x-0.5" />
                </span>
              </div>
              <span className="px-3 py-1 rounded-full bg-slate-950/80 border border-slate-700/80 text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-slate-200 group-hover:text-[#b8f249] backdrop-blur-md transition-colors shadow-lg">
                WATCH NOW
              </span>
            </button>
          </div>

          <div className="lg:col-span-3 space-y-3.5">
            <div className="rounded-[18px] bg-[#0e1612]/85 border border-white/10 p-3 backdrop-blur-md shadow-lg grid grid-cols-2 gap-x-3 gap-y-2.5 lg:grid-cols-1">
              {slide.specs.map((spec) => {
                const Icon = spec.icon;
                return (
                  <div key={spec.label} className="flex items-center gap-3">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#b8f249]/15 text-[#b8f249] border border-[#b8f249]/25">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[12.5px] sm:text-xs font-bold text-white leading-tight truncate">{spec.label}</div>
                      <div className="text-[10.5px] sm:text-[10px] font-normal text-slate-400 truncate">{spec.sub}</div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="rounded-[14px] bg-[#b8f249] text-[#141d17] p-2.5 text-center shadow-lg space-y-0.5">
              <div className="text-sm sm:text-base font-bold tracking-tight">{slide.priceTag}</div>
              <p className="text-[10px] sm:text-[9px] font-semibold text-[#141d17]/70 uppercase tracking-wider">{slide.priceSub}</p>
            </div>
          </div>
        </div>

        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2">
          {promoSlides.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setCurrentSlide(i)}
              className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${i === currentSlide
                  ? "w-6 bg-[#b8f249]"
                  : "w-2 bg-white/40 hover:bg-white/70"
                }`}
              aria-label={`Go to promotion slide ${i + 1}`}
            />
          ))}
        </div>
      </div>

      {activeVideoUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200">
          <div className="relative w-full max-w-4xl bg-[#141d17] rounded-[22px] overflow-hidden border border-white/10 shadow-2xl space-y-0">
            <div className="flex items-center justify-between px-4 py-3 bg-slate-950 border-b border-slate-800 text-white">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  <Play className="h-4 w-4 fill-current" />
                </span>
                <div>
                  <h3 className="text-xs sm:text-sm font-semibold text-white leading-tight">
                    {activeVideoTitle || "Promotional Video"}
                  </h3>
                  <p className="text-[10px] text-slate-400 font-normal">TradeEthiopia Featured Showcase</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveVideoUrl(null)}
                className="rounded-full p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                aria-label="Close video player"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="relative aspect-video bg-black flex items-center justify-center overflow-hidden group">
              <video
                ref={videoRef}
                key={activeVideoUrl}
                src={activeVideoUrl}
                controls
                playsInline
                preload="metadata"
                className="w-full h-full object-contain"
                poster={slide?.image || "/images/promotions/coffee-roaster-hero.png"}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onEnded={() => setIsPlaying(false)}
              >
                Your browser does not support playing HTML5 videos.
              </video>

              {(!isPlaying || isMuted) && (
                <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center gap-3 transition-all">
                  <button
                    type="button"
                    onClick={() => void playVideoWithSound()}
                    className="flex items-center gap-3 px-6 py-3.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-2xl transition-all hover:scale-105 active:scale-95 cursor-pointer border border-emerald-400/50 backdrop-blur-md"
                  >
                    <Play className="h-6 w-6 fill-current" />
                    {isMuted ? "Click to Play with Sound" : "Click to Play Video"}
                  </button>
                  {isMuted && (
                    <span className="text-xs text-slate-200 bg-slate-900/80 px-3 py-1 rounded-md border border-slate-700 backdrop-blur-xs font-medium">
                      🔊 Audio disabled by browser policy until clicked
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="px-4 py-3 bg-slate-950 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-white">
              <p className="text-[11px] text-slate-300 font-normal">
                Want to showcase your commodities or equipment on TradeEthiopia?
              </p>
              <Link
                href="/add-listing"
                onClick={() => setActiveVideoUrl(null)}
                className="px-4 py-2 rounded-full bg-[#b8f249] hover:bg-[#c7fb5c] text-[#141d17] font-bold text-xs shadow-sm transition-all whitespace-nowrap"
              >
                Advertise Now &rarr;
              </Link>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
