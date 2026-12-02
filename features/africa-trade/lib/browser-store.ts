"use client";

import { useSyncExternalStore } from "react";

/**
 * Tiny per-browser stores for "Recently viewed" and "Compare".
 *
 * Privacy: only public listing facts already shown on the page are stored
 * (id, title, image, price text, country), in this browser's localStorage —
 * never contact details, account data or anything sent to a server. Every
 * access is wrapped in try/catch: private mode or blocked storage simply means
 * the features start empty.
 */

export interface ListingSnapshot {
  key: string; // `${source}:${id}`
  id: string;
  source: "catalog" | "seller";
  href: string;
  title: string;
  image: string | null;
  /** Stand-in photo for listings without one (optional: older stored items lack it). */
  sampleImage?: string | null;
  priceText: string;
  countryCode: string;
  countryName: string;
  categoryLabel: string;
  supplierName: string | null;
}

const EVENT = "africa-trade-store";
export const RECENT_KEY = "africa-trade:recently-viewed:v1";
export const COMPARE_KEY = "africa-trade:compare:v1";
export const RECENT_LIMIT = 12;
export { COMPARE_LIMIT } from "./compare-config";
import { COMPARE_LIMIT } from "./compare-config";

const EMPTY: ListingSnapshot[] = [];
const cache = new Map<string, { raw: string | null; value: ListingSnapshot[] }>();

function read(storageKey: string): ListingSnapshot[] {
  try {
    const raw = window.localStorage.getItem(storageKey);
    const cached = cache.get(storageKey);
    if (cached && cached.raw === raw) return cached.value;
    const parsed = raw ? JSON.parse(raw) : [];
    const value = Array.isArray(parsed) ? (parsed as ListingSnapshot[]).filter((item) => item && typeof item.key === "string") : EMPTY;
    cache.set(storageKey, { raw, value });
    return value;
  } catch {
    return EMPTY;
  }
}

function write(storageKey: string, value: ListingSnapshot[]) {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(value));
  } catch {
    // Storage unavailable: the feature just doesn't persist.
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(callback: () => void) {
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", callback); // other tabs
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

export function useListingStore(storageKey: string): ListingSnapshot[] {
  return useSyncExternalStore(
    subscribe,
    () => read(storageKey),
    () => EMPTY,
  );
}

export function recordRecentlyViewed(item: ListingSnapshot) {
  const next = [item, ...read(RECENT_KEY).filter((existing) => existing.key !== item.key)].slice(0, RECENT_LIMIT);
  write(RECENT_KEY, next);
}

export function clearRecentlyViewed() {
  write(RECENT_KEY, []);
}

/** Adds or removes a listing from the comparison; returns false when the list is full. */
export function toggleCompare(item: ListingSnapshot): boolean {
  const current = read(COMPARE_KEY);
  if (current.some((existing) => existing.key === item.key)) {
    write(COMPARE_KEY, current.filter((existing) => existing.key !== item.key));
    return true;
  }
  if (current.length >= COMPARE_LIMIT) return false;
  write(COMPARE_KEY, [...current, item]);
  return true;
}

export function removeFromCompare(key: string) {
  write(COMPARE_KEY, read(COMPARE_KEY).filter((existing) => existing.key !== key));
}

export function clearCompare() {
  write(COMPARE_KEY, []);
}
