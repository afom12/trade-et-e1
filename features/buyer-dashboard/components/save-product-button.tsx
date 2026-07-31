"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Heart, Loader2, LockKeyhole } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import {
  useSavedProductsContext,
  SAVED_PRODUCT_QUERY_KEY,
  SavedProductsAccessError,
  type SavedProductKind,
} from "./saved-products-provider";

interface SaveProductButtonProps {
  b2bProductId?: string;
  localProductId?: string;
  africaProductId?: string;
  className?: string;
  variant?: "icon" | "labeled";
}

export function SaveProductButton({
  b2bProductId,
  localProductId,
  africaProductId,
  className,
  variant = "icon",
}: SaveProductButtonProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { toast } = useToast();
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const shared = useSavedProductsContext();
  const userId = session?.user?.id ?? null;

  const kind: SavedProductKind | null = b2bProductId
    ? "b2b"
    : localProductId
      ? "local"
      : africaProductId
        ? "africa"
        : null;
  const productId = b2bProductId ?? localProductId ?? africaProductId ?? null;
  const query = kind && productId ? `${SAVED_PRODUCT_QUERY_KEY[kind]}=${encodeURIComponent(productId)}` : null;

  // Standalone state — only used when no SavedProductsProvider is present.
  const [standaloneSaved, setStandaloneSaved] = useState(false);
  const [checking, setChecking] = useState(!shared);
  const [toggling, setToggling] = useState(false);
  const [standaloneCanSave, setStandaloneCanSave] = useState<boolean | null>(null);

  useEffect(() => {
    // With a provider, saved state is already hydrated in one shared request.
    if (shared || !query) {
      setChecking(false);
      return;
    }
    if (!userId || sessionPending) {
      setChecking(false);
      return;
    }
    let cancelled = false;
    setChecking(true);
    fetch(`/api/saved-products?${query}`)
      .then((res) => {
        setStandaloneCanSave(res.ok ? true : res.status === 403 ? false : null);
        return res.json();
      })
      .then((data) => {
        if (!cancelled) setStandaloneSaved(!!data.saved);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setChecking(false);
      });
    return () => {
      cancelled = true;
    };
  }, [shared, query, userId, sessionPending]);

  const saved = shared && kind && productId ? shared.isSaved(kind, productId) : standaloneSaved;
  const canSaveProducts = shared ? shared.canSaveProducts : standaloneCanSave;

  const handleToggle = useCallback(
    async (e: React.MouseEvent) => {
      // These buttons commonly sit inside product cards that are themselves links.
      e.preventDefault();
      e.stopPropagation();

      if (!kind || !productId || !query) return;

      if (!userId) {
        router.push(`/sign-in?callbackUrl=${encodeURIComponent(pathname || "/")}`);
        return;
      }

      if (canSaveProducts === false) {
        toast({
          title: "Save products requires a buyer package",
          description: "Choose a package that includes Save products.",
        });
        router.push("/packages?audience=BUYER");
        return;
      }

      setToggling(true);
      try {
        let nowSaved: boolean;

        if (shared) {
          nowSaved = await shared.toggle(kind, productId);
        } else if (saved) {
          const res = await fetch(`/api/saved-products?${query}`, { method: "DELETE" });
          if (!res.ok) {
            if (res.status === 403) throw new SavedProductsAccessError();
            throw new Error(`Request failed with ${res.status}`);
          }
          setStandaloneSaved(false);
          nowSaved = false;
        } else {
          const res = await fetch("/api/saved-products", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ [SAVED_PRODUCT_QUERY_KEY[kind]]: productId }),
          });
          if (!res.ok) throw new Error(`Request failed with ${res.status}`);
          setStandaloneSaved(true);
          nowSaved = true;
        }

        toast({
          title: nowSaved ? "Product saved" : "Removed from Saved Products",
          description: nowSaved ? "Find it anytime in My Dashboard → Saved Products." : undefined,
        });
      } catch (err) {
        console.error("Failed to toggle saved product:", err);
        if (err instanceof SavedProductsAccessError) {
          toast({
            title: "Save products requires a buyer package",
            description: "Choose a package that includes Save products.",
          });
          router.push("/packages?audience=BUYER");
          return;
        }
        toast({
          title: "Couldn't update Saved Products",
          description: "Please check your connection and try again.",
          variant: "destructive",
        });
      } finally {
        setToggling(false);
      }
    },
    [kind, productId, query, userId, canSaveProducts, router, pathname, shared, saved, toast]
  );

  if (!kind || !productId) return null;

  const busy = checking || toggling;

  if (variant === "labeled") {
    return (
      <button
        type="button"
        onClick={handleToggle}
        disabled={busy}
        aria-pressed={saved}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition-all",
          saved
            ? "border-rose-300 bg-rose-50 text-rose-600 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-400"
            : "border-slate-200 bg-white text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300",
          className
        )}
      >
        {toggling ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : canSaveProducts === false ? <LockKeyhole className="h-3.5 w-3.5" /> : <Heart className={cn("h-3.5 w-3.5", saved && "fill-current")} />}
        {canSaveProducts === false ? "Save with package" : saved ? "Saved" : "Save"}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={busy}
      aria-pressed={saved}
      aria-label={saved ? "Remove from saved" : "Save product"}
      className={cn(
        "flex h-9 w-9 items-center justify-center rounded-full border shadow-sm backdrop-blur-sm transition-all active:scale-90",
        saved
          ? "border-rose-300 bg-rose-50 text-rose-600 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-400"
          : "border-slate-200 bg-white/90 text-slate-500 hover:text-rose-600 dark:border-white/10 dark:bg-black/40 dark:text-slate-300",
        className
      )}
    >
      {toggling ? <Loader2 className="h-4 w-4 animate-spin" /> : canSaveProducts === false ? <LockKeyhole className="h-4 w-4" /> : <Heart className={cn("h-4 w-4", saved && "fill-current")} />}
    </button>
  );
}
