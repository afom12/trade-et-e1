"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { authClient } from "@/lib/auth-client";

export type SavedProductKind = "b2b" | "local" | "africa";

const QUERY_KEY: Record<SavedProductKind, string> = {
  b2b: "b2bProductId",
  local: "localProductId",
  africa: "africaProductId",
};

interface SavedRow {
  b2bProductId: string | null;
  localProductId: string | null;
  africaProductId: string | null;
}

interface SavedProductsContextValue {
  ready: boolean;
  isSaved: (kind: SavedProductKind, id: string) => boolean;
  toggle: (kind: SavedProductKind, id: string) => Promise<boolean>;
}

const SavedProductsContext = createContext<SavedProductsContextValue | null>(null);

/** Key used inside the local Set — namespaced so ids can't collide across kinds. */
function key(kind: SavedProductKind, id: string) {
  return `${kind}:${id}`;
}

/**
 * Hydrates every heart on the page from a single `GET /api/saved-products`
 * call, instead of each button fetching its own state (which would fire one
 * authenticated query per product card on a grid).
 *
 * Signed-out users cost nothing: no request is made and every product simply
 * reads as unsaved until they sign in.
 */
export function SavedProductsProvider({ children }: { children: ReactNode }) {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const userId = session?.user?.id;

  const [savedKeys, setSavedKeys] = useState<Set<string>>(new Set());
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (sessionPending) return;

    if (!userId) {
      setSavedKeys(new Set());
      setReady(true);
      return;
    }

    let cancelled = false;
    setReady(false);

    fetch("/api/saved-products")
      .then((res) => (res.ok ? res.json() : { saved: [] }))
      .then((data: { saved?: SavedRow[] }) => {
        if (cancelled) return;
        const next = new Set<string>();
        for (const row of data.saved ?? []) {
          if (row.b2bProductId) next.add(key("b2b", row.b2bProductId));
          if (row.localProductId) next.add(key("local", row.localProductId));
          if (row.africaProductId) next.add(key("africa", row.africaProductId));
        }
        setSavedKeys(next);
      })
      .catch((err) => console.error("Failed to load saved products:", err))
      .finally(() => {
        if (!cancelled) setReady(true);
      });

    return () => {
      cancelled = true;
    };
  }, [userId, sessionPending]);

  const isSaved = useCallback(
    (kind: SavedProductKind, id: string) => savedKeys.has(key(kind, id)),
    [savedKeys]
  );

  /**
   * Optimistically flips local state, then reconciles with the server and
   * reverts if the write failed. Returns the resulting saved state.
   */
  const toggle = useCallback(
    async (kind: SavedProductKind, id: string) => {
      const k = key(kind, id);
      const wasSaved = savedKeys.has(k);
      const nextSaved = !wasSaved;

      setSavedKeys((prev) => {
        const next = new Set(prev);
        if (nextSaved) next.add(k);
        else next.delete(k);
        return next;
      });

      try {
        const res = nextSaved
          ? await fetch("/api/saved-products", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ [QUERY_KEY[kind]]: id }),
            })
          : await fetch(`/api/saved-products?${QUERY_KEY[kind]}=${encodeURIComponent(id)}`, {
              method: "DELETE",
            });

        if (!res.ok) throw new Error(`Request failed with ${res.status}`);
        return nextSaved;
      } catch (err) {
        // Revert the optimistic update so the UI matches reality.
        setSavedKeys((prev) => {
          const next = new Set(prev);
          if (wasSaved) next.add(k);
          else next.delete(k);
          return next;
        });
        throw err;
      }
    },
    [savedKeys]
  );

  const value = useMemo<SavedProductsContextValue>(
    () => ({ ready, isSaved, toggle }),
    [ready, isSaved, toggle]
  );

  return <SavedProductsContext.Provider value={value}>{children}</SavedProductsContext.Provider>;
}

/**
 * Returns the shared saved-products state, or null when rendered outside a
 * provider — callers fall back to fetching their own single-product state.
 */
export function useSavedProductsContext() {
  return useContext(SavedProductsContext);
}

export { QUERY_KEY as SAVED_PRODUCT_QUERY_KEY };
