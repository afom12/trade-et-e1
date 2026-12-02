"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  Check,
  Loader2,
  Lock,
  MapPin,
  MessageSquare,
  Package,
  PhoneCall,
  Search,
  Star,
  Store,
  X,
} from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { MarketplaceFooter } from "@/features/marketplaces/components/marketplace-footer";
import { toast } from "@/hooks/use-toast";
import { authClient } from "@/lib/auth-client";
import { sellIntentHref } from "@/lib/sell-intent";
import { cn } from "@/lib/utils";

const SmartLeadModal = dynamic(() =>
  import("@/components/smart-lead-modal").then((module) => module.SmartLeadModal),
);

export interface SupplierApiItem {
  id: string;
  unlocked: boolean;
  profileVisible: boolean;
  displayName: string | null;
  legalName: string | null;
  phone: string | null;
  email: string | null;
  city: string | null;
  region: string | null;
  verified: boolean;
  productCount: number;
  /** Public storefront fields; absent when the identity is withheld. */
  logoUrl?: string | null;
  tagline?: string | null;
  countryCode?: string | null;
  featured?: boolean;
}

type SortKey = "featured" | "listings" | "name";

const SORTS: Array<{ id: SortKey; label: string }> = [
  { id: "featured", label: "Featured first" },
  { id: "listings", label: "Most listings" },
  { id: "name", label: "Name A–Z" },
];

const locationOf = (s: SupplierApiItem) =>
  [s.city, s.region && s.region !== s.city ? s.region : null].filter(Boolean).join(", ") ||
  (s.countryCode === "ET" || !s.countryCode ? "Ethiopia" : s.countryCode);

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "CO";

export default function B2BSuppliersClient({ initialSuppliers }: { initialSuppliers: SupplierApiItem[] }) {
  const { data: session } = authClient.useSession();
  const [searchQuery, setSearchQuery] = useState("");
  const [suppliers, setSuppliers] = useState<SupplierApiItem[]>(initialSuppliers);
  const [loading, setLoading] = useState(false);
  const lastLoadedQuery = useRef<string | null>(null);

  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [location, setLocation] = useState("");
  const [sort, setSort] = useState<SortKey>("featured");

  const [unlockModalOpen, setUnlockModalOpen] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState<SupplierApiItem | null>(null);

  const fetchSuppliers = useCallback(async (q: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/suppliers?track=international_b2b${q ? `&search=${encodeURIComponent(q)}` : ""}`);
      const responseText = await res.text();
      let data: Record<string, unknown> = {};

      if (responseText) {
        try {
          data = JSON.parse(responseText) as Record<string, unknown>;
        } catch {
          throw new Error(`Supplier service returned an invalid response (${res.status}).`);
        }
      }

      if (!res.ok) {
        throw new Error(typeof data.error === "string" ? data.error : `Could not load suppliers (${res.status}).`);
      }

      setSuppliers(Array.isArray(data.suppliers) ? (data.suppliers as SupplierApiItem[]) : []);
    } catch (err) {
      console.error("Failed to load suppliers:", err);
      toast({
        title: "Couldn’t load suppliers",
        description: err instanceof Error ? err.message : "Please refresh the page and try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!session?.user?.id && !searchQuery.trim()) return;
    const queryKey = `${session?.user?.id ?? "public"}\u0000${searchQuery.trim()}`;
    if (lastLoadedQuery.current === queryKey) return;
    lastLoadedQuery.current = queryKey;
    const timer = setTimeout(() => fetchSuppliers(searchQuery), 300);
    return () => clearTimeout(timer);
  }, [searchQuery, fetchSuppliers, session?.user?.id]);

  const handleContactSupplier = (sup: SupplierApiItem) => {
    setSelectedSupplier(sup);
    setLeadModalOpen(true);
  };

  const openUnlockDialog = (sup: SupplierApiItem) => {
    setSelectedSupplier(sup);
    setUnlockModalOpen(true);
  };

  /** Reveals the supplier contact details for free. */
  const handleConfirmUnlock = async () => {
    if (!selectedSupplier) return;
    setUnlocking(true);
    try {
      const res = await fetch("/api/buyer/suppliers/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyId: selectedSupplier.id }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        toast({
          title: "Couldn't reveal supplier details",
          description: data.error || "Please try again.",
          variant: "destructive",
        });
        return;
      }

      setUnlockModalOpen(false);
      toast({
        title: data.alreadyUnlocked ? "Already revealed" : "Contact details revealed",
        description: "Full company name and contact details are now visible.",
      });
      // Re-fetch so the card renders the now-visible identity from the server.
      await fetchSuppliers(searchQuery);
    } catch (err) {
      console.error("Failed to unlock supplier:", err);
      toast({
        title: "Couldn't reveal supplier details",
        description: "Please check your connection and try again.",
        variant: "destructive",
      });
    } finally {
      setUnlocking(false);
    }
  };

  // ── Figures from the loaded directory (never estimated) ──
  const stats = useMemo(
    () => ({
      total: suppliers.length,
      verified: suppliers.filter((s) => s.verified).length,
      listings: suppliers.reduce((sum, s) => sum + (s.productCount || 0), 0),
    }),
    [suppliers],
  );

  const locations = useMemo(
    () =>
      [...new Set(suppliers.filter((s) => s.profileVisible).map(locationOf))].sort((a, b) => a.localeCompare(b)),
    [suppliers],
  );

  const visible = useMemo(() => {
    const list = suppliers.filter(
      (s) =>
        (!verifiedOnly || s.verified) &&
        (!featuredOnly || s.featured) &&
        (!location || (s.profileVisible && locationOf(s) === location)),
    );
    if (sort === "listings") return [...list].sort((a, b) => b.productCount - a.productCount);
    if (sort === "name")
      return [...list].sort((a, b) =>
        (a.displayName ?? "￿").localeCompare(b.displayName ?? "￿", undefined, { sensitivity: "base" }),
      );
    return list; // server order: featured first, then newest
  }, [suppliers, verifiedOnly, featuredOnly, location, sort]);

  const filtersActive = verifiedOnly || featuredOnly || Boolean(location) || Boolean(searchQuery.trim());
  const clearFilters = () => {
    setVerifiedOnly(false);
    setFeaturedOnly(false);
    setLocation("");
    setSearchQuery("");
  };

  return (
    <div className="min-h-screen bg-[#f6f7f6] pb-0 pt-[118px] text-slate-900 md:pt-[104px]">
      <div className="border-b border-slate-200 bg-white py-3">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <Breadcrumbs
            items={[
              { label: "B2B Trade", href: "/marketplace/b2b/products" },
              { label: "Verified Suppliers & Exporters Directory" },
            ]}
          />
        </div>
      </div>

      {/* ── Hero ── */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#082a19] via-[#0b4627] to-[#0a3a21] text-white">
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#b8f249]/10" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 left-1/3 h-72 w-72 rounded-full border border-white/10" />

        <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-[#d6f7a3]">
            <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Supplier directory · International B2B
          </p>
          <h1 className="mt-4 max-w-3xl text-3xl font-semibold leading-tight tracking-tight sm:text-[42px]">
            Find verified Ethiopian suppliers and exporters
          </h1>
          <p className="mt-3 max-w-2xl text-sm font-normal leading-relaxed text-white/75 sm:text-base">
            Browse company profiles, see what each supplier lists, and contact them directly about products and
            sourcing. Verified companies are approved by the TradeEthiopia verification team.
          </p>

          <label className="mt-7 flex max-w-2xl items-center gap-3 rounded-2xl bg-white p-2 pl-4 text-slate-900 shadow-[0_20px_40px_-20px_rgba(0,0,0,0.5)]">
            <Search className="h-5 w-5 shrink-0 text-slate-400" aria-hidden="true" />
            <span className="sr-only">Search suppliers</span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by company name…"
              className="w-full bg-transparent py-2 text-sm font-normal placeholder:text-slate-400 focus:outline-none"
            />
            {loading && <Loader2 className="h-4 w-4 shrink-0 animate-spin text-emerald-600" aria-label="Searching" />}
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchQuery("")}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </label>

          <dl className="mt-8 grid max-w-xl grid-cols-3 gap-4 border-t border-white/10 pt-6">
            {[
              { label: "Suppliers listed", value: stats.total },
              { label: "Verified", value: stats.verified },
              { label: "Live listings", value: stats.listings },
            ].map((item) => (
              <div key={item.label}>
                <dt className="text-xs font-normal text-white/60">{item.label}</dt>
                <dd className="mt-1 text-2xl font-semibold tabular-nums">{item.value.toLocaleString()}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <main className="mx-auto max-w-7xl space-y-5 px-4 py-8 sm:px-6">
        {/* ── Toolbar ── */}
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <ToggleChip on={verifiedOnly} onClick={() => setVerifiedOnly((v) => !v)} icon={BadgeCheck}>
              Verified only
            </ToggleChip>
            <ToggleChip on={featuredOnly} onClick={() => setFeaturedOnly((v) => !v)} icon={Star}>
              Featured
            </ToggleChip>
            <select
              aria-label="Location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="h-9 rounded-full border border-slate-200 bg-white px-3 text-sm font-normal text-slate-700 focus:border-emerald-600 focus:outline-none"
            >
              <option value="">All locations</option>
              {locations.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
            {filtersActive && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-normal text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" /> Clear
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 text-sm">
            <span className="font-normal text-slate-500" aria-live="polite">
              {visible.length.toLocaleString()} {visible.length === 1 ? "supplier" : "suppliers"}
            </span>
            <select
              aria-label="Sort suppliers"
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              className="h-9 rounded-full border border-slate-200 bg-white px-3 text-sm font-normal text-slate-700 focus:border-emerald-600 focus:outline-none"
            >
              {SORTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* ── Directory ── */}
        {visible.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <Building2 className="h-6 w-6" aria-hidden="true" />
            </span>
            <p className="text-base font-medium text-slate-800">
              {loading ? "Searching suppliers…" : "No suppliers match your search"}
            </p>
            {!loading && filtersActive && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-sm font-normal text-emerald-700 underline-offset-4 hover:underline"
              >
                Clear search and filters
              </button>
            )}
          </div>
        ) : (
          <ul
            className={cn(
              "grid grid-cols-1 gap-4 transition-opacity sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
              loading && "opacity-60",
            )}
            aria-busy={loading}
          >
            {visible.map((sup) => (
              <li key={sup.id} className="flex">
                <SupplierCard sup={sup} onContact={handleContactSupplier} onReveal={openUnlockDialog} />
              </li>
            ))}
          </ul>
        )}

        <Link
          href="/marketplace/b2b/products"
          className="inline-flex items-center gap-1.5 text-sm font-normal text-slate-500 transition hover:text-emerald-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to B2B marketplace
        </Link>

        {/* ── Supplier call to action ── */}
        <section className="flex flex-col items-start gap-4 rounded-2xl border border-emerald-900/10 bg-white p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Store className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-medium text-slate-900">Are you a supplier or exporter?</h2>
              <p className="mt-0.5 text-sm font-normal text-slate-500">
                Create your company profile, list your products and get verified to reach buyers.
              </p>
            </div>
          </div>
          <Link
            href={sellIntentHref("/marketplace/b2b/suppliers")}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#0b4627] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#08351d]"
          >
            Become a supplier <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>
      </main>

      {/* ── Reveal contact details ── */}
      {unlockModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reveal-title"
        >
          <div className="relative w-full max-w-md space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-8">
            <button
              type="button"
              aria-label="Close"
              onClick={() => setUnlockModalOpen(false)}
              className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-5 w-5" />
            </button>

            {session?.user?.id ? (
              <>
                <div className="space-y-2 text-center">
                  <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                    <BadgeCheck className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <h3 id="reveal-title" className="text-xl font-semibold text-slate-900">
                    Reveal contact details
                  </h3>
                  <p className="text-sm font-normal leading-relaxed text-slate-600">
                    The full company name, phone number and contact details of verified suppliers are free on
                    TradeEthiopia.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleConfirmUnlock}
                  disabled={unlocking}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0b4627] py-3 text-sm font-medium text-white transition hover:bg-[#08351d] disabled:opacity-60"
                >
                  {unlocking && <Loader2 className="h-4 w-4 animate-spin" />}
                  {unlocking ? "Revealing…" : "Reveal contact details"}
                </button>
                <button
                  type="button"
                  onClick={() => setUnlockModalOpen(false)}
                  className="w-full rounded-xl border border-slate-200 py-2.5 text-sm font-normal text-slate-600 transition hover:bg-slate-50"
                >
                  Not now
                </button>
              </>
            ) : (
              <>
                <div className="space-y-2 text-center">
                  <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-600">
                    <Lock className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <h3 id="reveal-title" className="text-xl font-semibold text-slate-900">
                    Sign in to see supplier details
                  </h3>
                  <p className="text-sm font-normal leading-relaxed text-slate-600">
                    Supplier names and phone numbers are free for everyone with an account. Sign in or create a free
                    account to continue.
                  </p>
                </div>
                <Link
                  href={`/sign-in?callbackUrl=${encodeURIComponent("/marketplace/b2b/suppliers")}`}
                  className="block w-full rounded-xl bg-[#0b4627] py-3 text-center text-sm font-medium text-white transition hover:bg-[#08351d]"
                >
                  Sign in for free
                </Link>
                <button
                  type="button"
                  onClick={() => setUnlockModalOpen(false)}
                  className="w-full rounded-xl border border-slate-200 py-2.5 text-sm font-normal text-slate-600 transition hover:bg-slate-50"
                >
                  Cancel
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Contact supplier lead modal */}
      {leadModalOpen ? (
        <SmartLeadModal
          isOpen={leadModalOpen}
          onClose={() => {
            setLeadModalOpen(false);
            setSelectedSupplier(null);
          }}
          defaultItemRequested={
            selectedSupplier?.displayName
              ? `Direct Supplier Contact Request for ${selectedSupplier.displayName}`
              : "Direct Supplier Inquiry"
          }
          source="DIRECT_CONTACT"
          track="international_b2b"
          targetCompanyId={selectedSupplier?.id}
        />
      ) : null}

      <MarketplaceFooter />
    </div>
  );
}

function ToggleChip({
  on,
  onClick,
  icon: Icon,
  children,
}: {
  on: boolean;
  onClick: () => void;
  icon: typeof Star;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        "inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm font-normal transition",
        on
          ? "border-[#0b4627] bg-[#0b4627] text-white"
          : "border-slate-200 bg-white text-slate-700 hover:border-slate-300",
      )}
    >
      {on ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Icon className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />}
      {children}
    </button>
  );
}

function SupplierCard({
  sup,
  onContact,
  onReveal,
}: {
  sup: SupplierApiItem;
  onContact: (s: SupplierApiItem) => void;
  onReveal: (s: SupplierApiItem) => void;
}) {
  const name = sup.displayName || "Verified supplier";
  const hidden = !sup.profileVisible;

  return (
    <article className="group relative flex w-full flex-col rounded-2xl border border-slate-200 bg-white p-5 transition duration-200 hover:-translate-y-0.5 hover:border-emerald-700/30 hover:shadow-[0_18px_36px_-22px_rgba(11,70,39,0.45)]">
      <div className="flex items-start gap-3.5">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white">
          {hidden ? (
            <Lock className="h-5 w-5 text-slate-400" aria-hidden="true" />
          ) : sup.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- company-uploaded logo from external storage
            <img src={sup.logoUrl} alt="" loading="lazy" className="h-full w-full object-contain p-1.5" />
          ) : (
            <span className="flex h-full w-full items-center justify-center bg-gradient-to-br from-emerald-50 to-emerald-100 text-base font-medium text-emerald-800">
              {initialsOf(name)}
            </span>
          )}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {sup.verified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800">
                <BadgeCheck className="h-3 w-3" aria-hidden="true" /> Verified
              </span>
            )}
            {sup.featured && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                <Star className="h-3 w-3 fill-amber-400 stroke-amber-500" aria-hidden="true" /> Featured
              </span>
            )}
          </div>
          {hidden ? (
            <h3 className="mt-1.5 text-[15px] font-medium text-slate-500">Verified supplier</h3>
          ) : (
            <h3 className="mt-1.5 text-[15px] font-medium leading-snug text-slate-900">
              <Link
                href={`/company/${sup.id}`}
                className="line-clamp-2 transition-colors after:absolute after:inset-0 group-hover:text-[#0b4627] focus-visible:outline-none"
              >
                {name}
              </Link>
            </h3>
          )}
          {!hidden && sup.legalName && sup.legalName !== sup.displayName && (
            <p className="truncate text-xs font-normal text-slate-500">{sup.legalName}</p>
          )}
        </div>
      </div>

      <p className="mt-3.5 line-clamp-2 min-h-[2.75rem] text-sm font-normal leading-relaxed text-slate-600">
        {hidden
          ? "Sign in to see this supplier's name and contact details. It's free."
          : sup.tagline || `International B2B supplier based in ${locationOf(sup)}.`}
      </p>

      <dl className="mt-4 grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-xl bg-slate-50 px-3 py-2">
          <dt className="flex items-center gap-1 font-normal text-slate-500">
            <MapPin className="h-3 w-3" aria-hidden="true" /> Location
          </dt>
          <dd className="mt-0.5 truncate font-medium text-slate-800">{hidden ? sup.region || "Ethiopia" : locationOf(sup)}</dd>
        </div>
        <div className="rounded-xl bg-slate-50 px-3 py-2">
          <dt className="flex items-center gap-1 font-normal text-slate-500">
            <Package className="h-3 w-3" aria-hidden="true" /> Listings
          </dt>
          <dd className="mt-0.5 font-medium tabular-nums text-slate-800">{sup.productCount.toLocaleString()}</dd>
        </div>
      </dl>

      {/* Only a revealed supplier's own number is shown. */}
      {sup.unlocked && sup.phone && (
        <a
          href={`tel:${sup.phone}`}
          className="relative z-10 mt-3 inline-flex items-center gap-1.5 text-sm font-normal text-[#075bbb] hover:underline"
        >
          <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" /> {sup.phone}
        </a>
      )}

      <div className="relative z-10 mt-auto grid grid-cols-2 gap-2 pt-5">
        {hidden ? (
          <button
            type="button"
            onClick={() => onReveal(sup)}
            className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0b4627] py-2.5 text-sm font-medium text-white transition hover:bg-[#08351d]"
          >
            <Lock className="h-3.5 w-3.5" aria-hidden="true" /> See supplier details
          </button>
        ) : (
          <>
            <Link
              href={`/company/${sup.id}`}
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 py-2.5 text-sm font-normal text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
            >
              View profile
            </Link>
            <button
              type="button"
              onClick={() => onContact(sup)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0b4627] py-2.5 text-sm font-medium text-white transition hover:bg-[#08351d] active:scale-[0.98]"
            >
              <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" /> Contact
            </button>
          </>
        )}
      </div>
    </article>
  );
}
