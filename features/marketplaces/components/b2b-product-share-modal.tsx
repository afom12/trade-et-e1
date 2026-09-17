"use client";

import React, { useState, useMemo } from "react";
import Image from "next/image";
import {
  Share2,
  Copy,
  Check,
  X,
  MessageCircle,
  Send,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { isAppwriteImage } from "@/lib/image-delivery";

export interface B2BShareableProduct {
  id: string;
  title: string;
  subtitle?: string | null;
  category?: string | null;
  price?: string | null;
  moq?: string | null;
  image?: string | null;
  supplier?: string | null;
  location?: string | null;
  contact?: string | null;
  badge?: string | null;
  detailUrl: string;
}

export function generateB2BProductShareCaption(
  product: B2BShareableProduct,
  origin?: string,
): { caption: string; fullShareText: string; url: string } {
  const baseUrl =
    origin ||
    (typeof window !== "undefined"
      ? window.location.origin
      : "https://tradethiopia.com");

  const fullUrl = product.detailUrl.startsWith("http")
    ? product.detailUrl
    : `${baseUrl}${product.detailUrl}`;

  const lines: string[] = [];
  lines.push(`📦 ${product.title}`);

  if (product.subtitle) {
    lines.push(`ℹ️ ${product.subtitle}`);
  }

  const specs: string[] = [];
  if (product.price && product.price !== "Price on Request") {
    specs.push(`💰 Price: ${product.price}`);
  }
  if (product.moq) {
    specs.push(`📊 MOQ: ${product.moq}`);
  }
  if (specs.length > 0) {
    lines.push(specs.join(" | "));
  }

  const meta: string[] = [];
  if (product.supplier) {
    meta.push(`🏢 Supplier: ${product.supplier}`);
  }
  if (product.location) {
    meta.push(`📍 ${product.location}`);
  }
  if (meta.length > 0) {
    lines.push(meta.join(" | "));
  }

  if (product.category) {
    lines.push(`🏷️ Category: ${product.category}`);
  }

  lines.push(`🛡️ TradeEthiopia Verified B2B Listing`);

  const caption = lines.join("\n");
  const fullShareText = `${caption}\n\n🔗 View Product & Request Quote:\n${fullUrl}`;

  return {
    caption,
    fullShareText,
    url: fullUrl,
  };
}

interface B2BProductShareModalProps {
  product: B2BShareableProduct | null;
  isOpen: boolean;
  onClose: () => void;
}

export function B2BProductShareModal({
  product,
  isOpen,
  onClose,
}: B2BProductShareModalProps) {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  const shareData = useMemo(() => {
    if (!product) return null;
    return generateB2BProductShareCaption(product);
  }, [product]);

  if (!isOpen || !product || !shareData) return null;

  const handleCopy = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareData.fullShareText);
      } else {
        // Fallback for older browsers
        const textarea = document.createElement("textarea");
        textarea.value = shareData.fullShareText;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      }

      setCopied(true);
      toast({
        title: "Product details & link copied!",
        description: "The full caption with product specifications and link has been copied to your clipboard.",
      });

      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast({
        title: "Copy failed",
        description: "Please manually copy the caption preview text below.",
        variant: "destructive",
      });
    }
  };

  const handleWhatsAppShare = () => {
    const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareData.fullShareText)}`;
    window.open(waUrl, "_blank", "noopener,noreferrer");
  };

  const handleTelegramShare = () => {
    const tgUrl = `https://t.me/share/url?url=${encodeURIComponent(shareData.url)}&text=${encodeURIComponent(shareData.caption)}`;
    window.open(tgUrl, "_blank", "noopener,noreferrer");
  };

  const handleDeviceShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${product.title} | TradeEthiopia B2B`,
          text: shareData.fullShareText,
          url: shareData.url,
        });
      } catch {
        // User cancelled or share failed, fallback to copy
        void handleCopy();
      }
    } else {
      void handleCopy();
    }
  };

  const hasNativeShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
      className="fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200 font-sans"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 bg-gradient-to-r from-[#0c244b] to-[#123875] text-white p-4 sm:p-5 flex items-center justify-between gap-3 border-b border-white/10 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-teal-500/20 text-teal-300 flex items-center justify-center shrink-0 border border-teal-400/30">
              <Share2 className="w-4 h-4" />
            </div>
            <div>
              <h3 id="share-modal-title" className="text-sm sm:text-base font-bold text-white leading-tight">
                Share B2B Product
              </h3>
              <p className="text-[11px] text-slate-300 font-normal">
                Includes full product details caption and verified link
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body Content */}
        <div className="p-4 sm:p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          {/* Product Summary Card */}
          <div className="flex items-center gap-3 p-2.5 sm:p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
            {product.image && (
              <div className="relative w-14 h-14 rounded-xl overflow-hidden bg-slate-200 shrink-0 border border-slate-200 dark:border-slate-700">
                <Image
                  src={product.image}
                  alt={product.title}
                  fill
                  sizes="56px"
                  unoptimized={isAppwriteImage(product.image)}
                  className="object-cover"
                />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded">
                {product.category || "International B2B"}
              </span>
              <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate mt-0.5">
                {product.title}
              </h4>
              <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-600 dark:text-slate-300 mt-0.5">
                <span className="text-[#0d9488] font-bold">{product.price}</span>
                {product.moq && (
                  <>
                    <span>•</span>
                    <span className="text-slate-500">MOQ: {product.moq}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Detailed Caption Preview Box */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-teal-600" />
                <span>Detail Caption (Included with Share Link):</span>
              </label>
              <button
                type="button"
                onClick={handleCopy}
                className="text-[11px] font-bold text-[#0d9488] hover:text-[#0b7a70] flex items-center gap-1 transition cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-600">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Caption</span>
                  </>
                )}
              </button>
            </div>

            <div className="relative rounded-2xl bg-slate-900 text-slate-100 p-3 sm:p-3.5 text-xs font-mono leading-relaxed border border-slate-800 shadow-inner overflow-hidden select-all group">
              <pre className="whitespace-pre-wrap break-words font-sans text-xs text-slate-200">
                {shareData.fullShareText}
              </pre>
            </div>
            <p className="text-[10px] text-slate-500 font-normal">
              When pasted into WhatsApp, Telegram, emails, or social media, this formatted caption is displayed automatically with the link.
            </p>
          </div>

          {/* Share Channels Grid */}
          <div className="space-y-2 pt-1">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Share to Platform:
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {/* WhatsApp */}
              <button
                type="button"
                onClick={handleWhatsAppShare}
                className="flex items-center justify-center gap-2 p-2.5 rounded-xl bg-[#25D366]/10 hover:bg-[#25D366]/20 text-[#128C7E] dark:text-[#25D366] font-bold text-xs border border-[#25D366]/30 transition active:scale-95 cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp</span>
              </button>

              {/* Telegram */}
              <button
                type="button"
                onClick={handleTelegramShare}
                className="flex items-center justify-center gap-2 p-2.5 rounded-xl bg-[#0088cc]/10 hover:bg-[#0088cc]/20 text-[#0088cc] font-bold text-xs border border-[#0088cc]/30 transition active:scale-95 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>Telegram</span>
              </button>
            </div>

            {hasNativeShare && (
              <button
                type="button"
                onClick={handleDeviceShare}
                className="w-full flex items-center justify-center gap-2 p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-semibold text-xs border border-slate-200 dark:border-slate-700 transition active:scale-95 cursor-pointer"
              >
                <Share2 className="w-4 h-4 text-teal-600" />
                <span>More Share Options (Device / Apps)</span>
              </button>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-3 sm:p-4 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <span className="text-[11px] text-slate-400 dark:text-slate-500 font-normal truncate">
            TradeEthiopia B2B Verification
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="px-4 py-1.5 rounded-md bg-[#0d9488] hover:bg-[#0f766e] text-white font-bold text-xs transition flex items-center gap-1.5 shadow-sm active:scale-95 cursor-pointer"
            >
              {copied ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Caption & Link</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
