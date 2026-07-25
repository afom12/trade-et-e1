"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Heart, Loader2 } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

interface SaveProductButtonProps {
  b2bProductId?: string;
  localProductId?: string;
  className?: string;
  variant?: "icon" | "labeled";
}

export function SaveProductButton({ b2bProductId, localProductId, className, variant = "icon" }: SaveProductButtonProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session, isPending: sessionPending } = authClient.useSession();

  const [saved, setSaved] = useState(false);
  const [checking, setChecking] = useState(true);
  const [toggling, setToggling] = useState(false);

  const query = b2bProductId ? `b2bProductId=${b2bProductId}` : `localProductId=${localProductId}`;

  useEffect(() => {
    if (!session?.user || sessionPending) {
      setChecking(false);
      return;
    }
    let cancelled = false;
    setChecking(true);
    fetch(`/api/saved-products?${query}`)
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) setSaved(!!data.saved);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setChecking(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.user?.id, sessionPending, query]);

  async function handleToggle(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();

    if (!session?.user) {
      router.push(`/sign-in?callbackUrl=${encodeURIComponent(pathname || "/")}`);
      return;
    }

    setToggling(true);
    try {
      if (saved) {
        await fetch(`/api/saved-products?${query}`, { method: "DELETE" });
        setSaved(false);
      } else {
        await fetch("/api/saved-products", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ b2bProductId, localProductId }),
        });
        setSaved(true);
      }
    } catch (err) {
      console.error("Failed to toggle saved product:", err);
    } finally {
      setToggling(false);
    }
  }

  const busy = checking || toggling;

  if (variant === "labeled") {
    return (
      <button
        type="button"
        onClick={handleToggle}
        disabled={busy}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition-all",
          saved
            ? "border-rose-300 bg-rose-50 text-rose-600 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-400"
            : "border-slate-200 bg-white text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300",
          className
        )}
      >
        {toggling ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Heart className={cn("h-3.5 w-3.5", saved && "fill-current")} />}
        {saved ? "Saved" : "Save"}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={busy}
      aria-label={saved ? "Remove from saved" : "Save product"}
      className={cn(
        "flex h-9 w-9 items-center justify-center rounded-full border shadow-sm backdrop-blur-sm transition-all active:scale-90",
        saved
          ? "border-rose-300 bg-rose-50 text-rose-600 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-400"
          : "border-slate-200 bg-white/90 text-slate-500 hover:text-rose-600 dark:border-white/10 dark:bg-black/40 dark:text-slate-300",
        className
      )}
    >
      {toggling ? <Loader2 className="h-4 w-4 animate-spin" /> : <Heart className={cn("h-4 w-4", saved && "fill-current")} />}
    </button>
  );
}
