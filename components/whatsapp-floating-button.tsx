"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { MessageCircle, X, PhoneCall, Sparkles } from "lucide-react";

const TOOLTIP_STORAGE_KEY = "whatsapp-tooltip-seen";
const POSITION_STORAGE_KEY = "whatsapp-button-position";
const BUTTON_SIZE = 56;
const EDGE_MARGIN = 24;

type Position = { x: number; y: number };

export function WhatsAppFloatingButton() {
  const pathname = usePathname();
  const [showTooltip, setShowTooltip] = useState(false);
  const [position, setPosition] = useState<Position | null>(null);
  const draggingRef = useRef(false);
  const movedRef = useRef(false);
  const dragOffsetRef = useRef({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    if (!window.localStorage.getItem(TOOLTIP_STORAGE_KEY)) {
      // Hydrate browser-only preference state after the component mounts.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setShowTooltip(true);
      window.localStorage.setItem(TOOLTIP_STORAGE_KEY, "1");
    }

    const savedPosition = window.localStorage.getItem(POSITION_STORAGE_KEY);
    if (savedPosition) {
      try {
        setPosition(JSON.parse(savedPosition));
      } catch {
        // ignore malformed stored position
      }
    }
  }, []);

  const clampPosition = (x: number, y: number): Position => {
    const maxX = window.innerWidth - BUTTON_SIZE - EDGE_MARGIN;
    const maxY = window.innerHeight - BUTTON_SIZE - EDGE_MARGIN;
    return {
      x: Math.min(Math.max(x, EDGE_MARGIN), Math.max(maxX, EDGE_MARGIN)),
      y: Math.min(Math.max(y, EDGE_MARGIN), Math.max(maxY, EDGE_MARGIN)),
    };
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLAnchorElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;

    draggingRef.current = true;
    movedRef.current = false;
    dragOffsetRef.current = {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLAnchorElement>) => {
    if (!draggingRef.current) return;
    movedRef.current = true;

    const fromRight = window.innerWidth - (event.clientX - dragOffsetRef.current.x) - BUTTON_SIZE;
    const fromBottom = window.innerHeight - (event.clientY - dragOffsetRef.current.y) - BUTTON_SIZE;

    setPosition(clampPosition(fromRight, fromBottom));
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLAnchorElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    event.currentTarget.releasePointerCapture(event.pointerId);

    if (position && typeof window !== "undefined") {
      window.localStorage.setItem(POSITION_STORAGE_KEY, JSON.stringify(position));
    }
  };

  const handleLinkClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (movedRef.current) {
      event.preventDefault();
    }
  };

  // Hidden in the admin dashboard and on sign-in screens, where its bubble
  // covers the form's submit button on smaller desktop screens.
  if (pathname?.startsWith("/dashboard") || pathname?.startsWith("/sign-in") || pathname?.startsWith("/admin/login")) {
    return null;
  }

  const phoneNumber = "251904944444";
  const defaultMessage = encodeURIComponent(
    "Hello TradeEthiopia Sourcing Desk, I would like to inquire about a product/package service."
  );
  const whatsappUrl = `https://wa.me/${phoneNumber}?text=${defaultMessage}`;

  const style = position
    ? { right: position.x, bottom: position.y }
    : undefined;

  return (
    <div
      ref={containerRef}
      className="fixed z-40 hidden lg:flex flex-col items-end gap-2 group touch-none"
      style={style ?? { right: 24, bottom: 24 }}
    >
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

      {/* Floating Action Button (draggable) */}
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={handleLinkClick}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className="relative flex items-center justify-center w-14 h-14 rounded-full bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-600 hover:to-green-700 text-white shadow-2xl hover:scale-110 active:scale-95 transition-all duration-300 ring-4 ring-emerald-500/20 cursor-grab active:cursor-grabbing"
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
