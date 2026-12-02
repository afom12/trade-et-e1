"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { termDaysLabel, type Marketplace, type ServiceCode } from "@/lib/new-pkgcontroller/policy";

export const API = "/api/admin/new-pkgcontroller";
export const selectClass = "h-10 rounded-md border border-input bg-background px-3 text-sm disabled:opacity-50";
export const tableClass = "w-full text-left text-sm [&_th]:px-4 [&_th]:py-3 [&_th]:font-medium [&_th]:text-muted-foreground [&_td]:px-4 [&_td]:py-4 [&_tr]:border-b";
export const marketNames: Record<Marketplace, string> = { LOCAL_SHOP: "Local Market", LOCAL_B2B: "Local B2B", AFRICA_B2B: "Africa Regional", GLOBAL_MARKET: "Global Market", INTERNATIONAL_B2B: "International B2B" };
export const label = (code: string) => code.toLowerCase().replaceAll("_", " ").replace(/\b\w/g, c => c.toUpperCase()).replaceAll("Rfq", "RFQ").replaceAll("B2b", "B2B");
export const money = (value: string | number | null, currency: string) => new Intl.NumberFormat("en-US", { style: "currency", currency }).format(Number(value ?? 0));
export const dateTime = (value: string | null) => value ? new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }).format(new Date(value)) + " UTC" : "—";
/** Billing term label. Day-based terms (termDays > 0) take precedence over months. */
export const term = (months: number, days = 0) => days > 0 ? termDaysLabel(days) : months === 0 ? "Forever" : months === 1 ? "Monthly" : months === 12 ? "Annual" : `${months} months`;

export interface Plan {
  catalogMarketplaceId?: string | null;
  id: string; slug: string; name: string; description: string; marketplaces: Marketplace[];
  price: string; currency: "ETB" | "USD"; termMonths: number; termDays?: number; maxListings: number;
  services: ServiceCode[]; isActive: boolean; _count?: { subscriptions: number };
}
export interface Subscription {
  id: string; planId: string; planName: string; companyId: string; price: string; currency: string;
  status: string; effectiveStatus: string; marketplaces: Marketplace[]; services: string[];
  termMonths: number; termDays?: number; maxListings: number; createdAt: string; approvedAt: string | null;
  startDate: string | null; endDate: string | null; paidAt: string | null; paymentReference: string | null;
  paymentMethod: "MANUAL" | "STRIPE";
  company: { displayName: string }; user: { name: string; email: string };
  events: { id: string; action: string; note: string | null; createdAt: string }[];
}
export interface ListResult<T> { total: number; page: number; limit: number; packages?: T[]; subscriptions?: T[] }

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API}${path}`, { ...init, cache: "no-store", headers: { "Content-Type": "application/json", ...init?.headers } });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error || `Unable to complete the request (${response.status}).`);
  if (!data) throw new Error("The server returned an unreadable response. Please retry.");
  return data as T;
}
// Session cache of GET responses: revisiting a tab or filter renders instantly
// from cache while a background request refreshes it (stale-while-revalidate).
const responseCache = new Map<string, unknown>();
const inflight = new Map<string, Promise<unknown>>();
/** Number of the newest request per path; only it may update the cache. */
const latestRequest = new Map<string, number>();
let requestCount = 0;

/**
 * `share` joins a request already in flight for the same path. Only a first
 * load may do that: a refresh after a save must not reuse a request started
 * before the save, which would bring back the old data (for example an
 * archived package still shown as active).
 */
function load<T>(path: string, signal?: AbortSignal, share = true): Promise<T> {
  const shared = share ? inflight.get(path) : undefined;
  if (shared) return shared as Promise<T>;
  const id = ++requestCount;
  latestRequest.set(path, id);
  const request = api<T>(path, { signal }).then(data => {
    // A slower, older request must not overwrite newer data.
    if (latestRequest.get(path) === id) responseCache.set(path, data);
    return data;
  }).finally(() => {
    if (inflight.get(path) === request) inflight.delete(path);
  });
  // Only unabortable (prefetch) requests are shared between callers.
  if (!signal) inflight.set(path, request);
  return request;
}

/** Warms the cache for a view the admin is likely to open next. */
export function prefetch(path: string) {
  if (!responseCache.has(path)) load(path).catch(() => undefined);
}

export function useApi<T>(path: string, revision: number) {
  const [result, setResult] = useState<{ path: string; revision: number; data: T | null; error: string | null } | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    load<T>(path, responseCache.has(path) ? controller.signal : undefined, revision === 0).then(data => {
      if (!controller.signal.aborted) setResult({ path, revision, data, error: null });
    }).catch(error => {
      if (!controller.signal.aborted) setResult({ path, revision, data: null, error: error instanceof Error ? error.message : "Unable to load data." });
    });
    return () => controller.abort();
  }, [path, revision]);
  const current = result?.path === path && result.revision === revision;
  const cached = responseCache.get(path) as T | undefined;
  return {
    data: current ? result.data : cached ?? null,
    error: current ? result.error : null,
    // Only a first-ever load blocks the view; cached views refresh in the background.
    loading: !current && cached === undefined,
    refreshing: !current,
  };
}

/** Every catalog plan (including archived), shared by report filters. */
export async function loadAllPlans(signal?: AbortSignal): Promise<Plan[]> {
  const first = await load<{ packages: Plan[]; total: number }>("/packages?page=1&limit=100", signal);
  const pages = Math.ceil(first.total / 100);
  // Fetch any remaining pages in parallel instead of one after another.
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, pages - 1) }, (_, i) => load<{ packages: Plan[] }>(`/packages?page=${i + 2}&limit=100`, signal)),
  );
  return [...first.packages, ...rest.flatMap(page => page.packages)];
}

export function cachedPlans(): Plan[] | null {
  const first = responseCache.get("/packages?page=1&limit=100") as { packages: Plan[]; total: number } | undefined;
  return first && first.packages.length >= first.total ? first.packages : null;
}
export function ErrorMessage({ message }: { message: string | null }) {
  return message ? <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">{message}</p> : null;
}
export function Pager({ page, total, busy, onChange }: { page: number; total: number; busy: boolean; onChange: (page: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / 25));
  return <div className="flex items-center justify-between gap-3 pt-4 text-sm text-muted-foreground">
    <span>{total} records · Page {page} of {pages}</span>
    <div className="flex gap-2"><Button variant="outline" size="sm" disabled={busy || page <= 1} onClick={() => onChange(page - 1)}>Previous</Button><Button variant="outline" size="sm" disabled={busy || page >= pages} onClick={() => onChange(page + 1)}>Next</Button></div>
  </div>;
}
export function Status({ value }: { value: string }) {
  const color = value === "ACTIVE" ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" : value === "PENDING" ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300" : "bg-muted text-muted-foreground";
  return <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${color}`}>{label(value)}</span>;
}
