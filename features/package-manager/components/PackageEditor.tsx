"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Dialog } from "radix-ui";
import { Check, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { marketplaces, planSchema, termDaysLabel } from "@/lib/new-pkgcontroller/policy";
import { getPackageFeatures, standardServicesFor } from "@/lib/new-pkgcontroller/package-features";
import { ErrorMessage, label, marketNames, money, type Plan } from "../shared";

type PlanInput = ReturnType<typeof planSchema.parse>;

interface PackageEditorProps {
  plan: Plan | null;
  initialGroup?: string;
  sectionName?: string;
  busy: boolean;
  /** Error returned by the server on the last save attempt. */
  serverError?: string | null;
  onSave: (input: PlanInput) => Promise<void>;
  onCancel: () => void;
}

/** Standard billing terms. Month presets keep numeric values ("1", "6"…). */
const TERM_PRESETS = [
  { value: "0", label: "No expiry (free packages only)", months: 0, days: 0 },
  { value: "1w", label: "1 week", months: 0, days: 7 },
  { value: "1", label: "1 month", months: 1, days: 0 },
  { value: "3", label: "3 months", months: 3, days: 0 },
  { value: "6", label: "6 months", months: 6, days: 0 },
  { value: "12", label: "1 year", months: 12, days: 0 },
] as const;

type CustomUnit = "days" | "weeks" | "months";

const MAX_CUSTOM: Record<CustomUnit, number> = { days: 3650, weeks: 520, months: 120 };
const DESCRIPTION_MAX = 1000;

const fieldLabel = "text-sm font-medium text-foreground";
const fieldHint = "text-xs text-muted-foreground";
const controlClass =
  "h-10 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-input/30";

function initialTerm(months: number, days: number) {
  const preset = TERM_PRESETS.find(p => p.months === months && p.days === days);
  if (preset) return { preset: preset.value as string, amount: 1, unit: "months" as CustomUnit };
  if (days > 0) {
    return days % 7 === 0
      ? { preset: "custom", amount: days / 7, unit: "weeks" as CustomUnit }
      : { preset: "custom", amount: days, unit: "days" as CustomUnit };
  }
  return { preset: "custom", amount: Math.max(1, months), unit: "months" as CustomUnit };
}

function resolveTerm(preset: string, amount: number, unit: CustomUnit) {
  if (preset !== "custom") {
    const found = TERM_PRESETS.find(p => p.value === preset) ?? TERM_PRESETS[2];
    return { termMonths: found.months, termDays: found.days };
  }
  const n = Math.max(1, Math.floor(amount || 1));
  if (unit === "months") return { termMonths: n, termDays: 0 };
  return { termMonths: 0, termDays: unit === "weeks" ? n * 7 : n };
}

function describeTerm(termMonths: number, termDays: number) {
  if (termDays > 0) return termDaysLabel(termDays);
  if (termMonths === 0) return "no expiry";
  if (termMonths % 12 === 0) return termMonths === 12 ? "1 year" : `${termMonths / 12} years`;
  return termMonths === 1 ? "1 month" : `${termMonths} months`;
}

/** Unique, URL-safe slug generated from the name; admins never type one. */
function generateSlug(name: string, termMonths: number, termDays: number) {
  const base = name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "package";
  const termCode = termDays > 0 ? `${termDays}d` : termMonths > 0 ? `${termMonths}m` : "free";
  const unique = crypto.randomUUID().replace(/-/g, "").slice(0, 6);
  return `${base}-${termCode}-${unique}`;
}

function FormSection({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="grid gap-4 py-6 first:pt-0 last:pb-0 md:grid-cols-[13rem_1fr] md:gap-8">
      <div className="space-y-1">
        <h3 id={id} className="text-sm font-semibold text-foreground">{title}</h3>
        <p className={fieldHint}>{description}</p>
      </div>
      <div className="min-w-0 space-y-4">{children}</div>
    </section>
  );
}

function SummaryRow({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 py-2 text-sm">
      <dt className="text-muted-foreground">{term}</dt>
      <dd className="text-right font-medium text-foreground">{children}</dd>
    </div>
  );
}

export function PackageEditor({
  plan,
  initialGroup,
  sectionName,
  busy,
  serverError,
  onSave,
  onCancel,
}: PackageEditorProps) {
  const [error, setError] = useState<string | null>(null);
  const [marketplaceError, setMarketplaceError] = useState<string | null>(null);
  // Standard published offers keep their fixed billing term.
  const published = getPackageFeatures(plan?.slug ?? "");

  const allAvailableMarketplaces = marketplaces.map(m => ({ slug: m, name: marketNames[m] ?? label(m) }));

  const defaultMarkets: readonly string[] = plan
    ? plan.marketplaces
    : initialGroup === "all-access" || initialGroup === "free"
    ? marketplaces
    : initialGroup === "local-b2b" || (initialGroup?.includes("local") && !initialGroup?.includes("shop"))
    ? ["LOCAL_B2B"]
    : initialGroup === "local-shop" || initialGroup?.includes("shop") || initialGroup?.includes("b2c")
    ? ["LOCAL_SHOP"]
    : initialGroup === "africa-b2b" || initialGroup?.includes("africa")
    ? ["AFRICA_B2B"]
    : initialGroup === "global-market"
    ? ["GLOBAL_MARKET"]
    : initialGroup === "international-b2b" || initialGroup?.includes("international")
    ? ["INTERNATIONAL_B2B"]
    : [];

  const defaultCurrency =
    plan?.currency ??
    (initialGroup === "all-access" ||
    initialGroup === "africa-b2b" ||
    initialGroup === "international-b2b" ||
    initialGroup?.includes("global") ||
    initialGroup?.includes("international") ||
    initialGroup?.includes("africa")
      ? "USD"
      : "ETB");

  const defaultListings =
    plan?.maxListings ??
    (initialGroup === "all-access"
      ? 500
      : initialGroup === "international-b2b" || initialGroup === "global-market"
      ? 300
      : initialGroup === "local-shop"
      ? 200
      : initialGroup === "africa-b2b"
      ? 150
      : initialGroup === "free"
      ? 3
      : 50);

  const defaultDescription =
    plan?.description ??
    (initialGroup === "all-access"
      ? "One subscription. Every market."
      : initialGroup === "global-market"
      ? "Sell worldwide with direct export and shipping support."
      : "");

  const [selectedMarkets, setSelectedMarkets] = useState<string[]>(() => [...defaultMarkets]);
  const [name, setName] = useState(plan?.name ?? "");
  const [description, setDescription] = useState(defaultDescription);
  const [price, setPrice] = useState(String(plan?.price ?? (initialGroup === "free" ? "0" : "")));
  const [currency, setCurrency] = useState<string>(defaultCurrency);
  const [listings, setListings] = useState(String(defaultListings));
  const [isActive, setIsActive] = useState(plan?.isActive ?? true);

  const start = initialTerm(plan?.termMonths ?? (initialGroup === "free" ? 0 : 1), plan?.termDays ?? 0);
  const [termPreset, setTermPreset] = useState(start.preset);
  const [customAmount, setCustomAmount] = useState(start.amount);
  const [customUnit, setCustomUnit] = useState<CustomUnit>(start.unit);
  const term = resolveTerm(termPreset, customAmount, customUnit);
  const effectiveTerm = published
    ? { termMonths: plan?.termMonths ?? 1, termDays: plan?.termDays ?? 0 }
    : term;

  const title = plan
    ? "Edit package"
    : initialGroup === "all-access"
    ? "Create All Access package"
    : initialGroup
    ? `Create ${initialGroup.split("-").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ")} package`
    : "Create package";

  const priceValue = Number(price);
  const priceLabel =
    price === "" || !Number.isFinite(priceValue)
      ? "—"
      : priceValue === 0
      ? "Free"
      : money(priceValue, currency);

  function toggleMarket(slug: string, checked: boolean) {
    setMarketplaceError(null);
    setSelectedMarkets(current =>
      checked ? marketplaces.filter(m => m === slug || current.includes(m)) : current.filter(m => m !== slug),
    );
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (selectedMarkets.length === 0) {
      setMarketplaceError("Select at least one marketplace for this package.");
      event.currentTarget.querySelector<HTMLInputElement>('input[name="marketplaces"]')?.focus();
      return;
    }
    setMarketplaceError(null);

    const trimmedName = name.trim();
    const { termMonths, termDays } = effectiveTerm;

    const parsed = planSchema.safeParse({
      name: trimmedName,
      // Existing packages keep their slug; new ones get a generated unique one.
      slug: plan?.slug ?? generateSlug(trimmedName, termMonths, termDays),
      description: description.trim(),
      price: priceValue,
      currency,
      termMonths,
      termDays,
      maxListings: Number(listings),
      marketplaces: selectedMarkets,
      // Existing packages keep their services; new ones get the standard set
      // for their marketplaces (services drive seller entitlements).
      services: plan?.services ?? standardServicesFor(selectedMarkets, marketplaces, priceValue === 0),
      isActive,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the package details.");
      return;
    }
    await onSave(parsed.data);
  }

  return (
    <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col" aria-label="Package editor">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 border-b px-6 py-5">
        <div className="min-w-0 space-y-1">
          <Dialog.Title className="text-lg font-semibold leading-tight tracking-tight">{title}</Dialog.Title>
          <Dialog.Description className="text-sm text-muted-foreground">
            {plan
              ? "Update pricing, limits and availability. Active sellers keep their current terms."
              : "Set up a package sellers can request from the marketplace."}
          </Dialog.Description>
          {sectionName && (
            <p className="pt-1">
              <span className="inline-flex items-center gap-1.5 rounded-full border bg-muted/40 px-2.5 py-0.5 text-xs text-muted-foreground">
                Section
                <span className="font-semibold text-foreground">{sectionName}</span>
              </span>
            </p>
          )}
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="-mr-2 -mt-1 shrink-0"
          disabled={busy}
          aria-label="Close editor"
          onClick={onCancel}
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* Body */}
      <div className="min-h-0 flex-1 overflow-y-auto">
        <fieldset disabled={busy} className="grid gap-0 lg:grid-cols-[1fr_17rem]">
          <div className="divide-y px-6 py-6">
            <FormSection
              id="package-marketplace-heading"
              title="Marketplaces"
              description="Where sellers can use this package."
            >
              <fieldset
                className="space-y-3"
                aria-describedby={marketplaceError ? "package-marketplace-error" : "package-marketplace-help"}
                aria-invalid={Boolean(marketplaceError)}
              >
                <legend className="sr-only">Included marketplaces</legend>
                <div className="flex items-center justify-between gap-2">
                  <p id="package-marketplace-help" className={fieldHint}>
                    {selectedMarkets.length} of {allAvailableMarketplaces.length} selected
                  </p>
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs"
                      disabled={selectedMarkets.length === marketplaces.length}
                      onClick={() => {
                        setSelectedMarkets([...marketplaces]);
                        setMarketplaceError(null);
                      }}
                    >
                      Select all
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs text-muted-foreground"
                      disabled={selectedMarkets.length === 0}
                      onClick={() => setSelectedMarkets([])}
                    >
                      Clear
                    </Button>
                  </div>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {allAvailableMarketplaces.map(m => {
                    const checked = selectedMarkets.includes(m.slug);
                    return (
                      <label
                        key={m.slug}
                        className={cn(
                          "flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 text-sm transition-colors",
                          "has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50",
                          checked
                            ? "border-primary/60 bg-primary/5 font-medium text-foreground"
                            : "text-muted-foreground hover:border-foreground/20 hover:bg-muted/40",
                          marketplaceError && "border-destructive/60",
                        )}
                      >
                        <input
                          type="checkbox"
                          name="marketplaces"
                          value={m.slug}
                          checked={checked}
                          onChange={e => toggleMarket(m.slug, e.target.checked)}
                          className="sr-only"
                        />
                        <span
                          aria-hidden
                          className={cn(
                            "flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors",
                            checked ? "border-primary bg-primary text-primary-foreground" : "border-input bg-background",
                          )}
                        >
                          {checked && <Check className="h-3 w-3" strokeWidth={3} />}
                        </span>
                        {m.name}
                      </label>
                    );
                  })}
                </div>
                {marketplaceError && (
                  <p id="package-marketplace-error" role="alert" className="text-sm text-destructive">
                    {marketplaceError}
                  </p>
                )}
              </fieldset>
            </FormSection>

            <FormSection
              id="package-details-heading"
              title="Package details"
              description="Shown to sellers on the package card."
            >
              <div className="space-y-2">
                <label htmlFor="package-name" className={fieldLabel}>Package name</label>
                <Input
                  id="package-name"
                  name="name"
                  required
                  minLength={2}
                  maxLength={120}
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="e.g. Local B2B Starter"
                  className="h-10"
                />
              </div>
              <div className="space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <label htmlFor="package-description" className={fieldLabel}>Description</label>
                  <span className={cn(fieldHint, "tabular-nums")} aria-hidden>
                    {description.length}/{DESCRIPTION_MAX}
                  </span>
                </div>
                <textarea
                  id="package-description"
                  name="description"
                  required
                  minLength={2}
                  maxLength={DESCRIPTION_MAX}
                  rows={3}
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="One short sentence sellers will see on the package card."
                  className={cn(controlClass, "h-auto min-h-20 resize-y py-2 leading-relaxed placeholder:text-muted-foreground")}
                />
              </div>
            </FormSection>

            <FormSection
              id="package-pricing-heading"
              title="Pricing & billing"
              description="Sellers pay once for the full term."
            >
              <div className="grid gap-4 sm:grid-cols-[1fr_7rem]">
                <div className="space-y-2">
                  <label htmlFor="package-price" className={fieldLabel}>Price for the full term</label>
                  <Input
                    id="package-price"
                    name="price"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={9999999999.99}
                    step="0.01"
                    required
                    placeholder="0.00"
                    value={price}
                    onChange={e => setPrice(e.target.value)}
                    className="h-10 tabular-nums"
                  />
                </div>
                <div className="space-y-2">
                  <label htmlFor="package-currency" className={fieldLabel}>Currency</label>
                  <select
                    id="package-currency"
                    name="currency"
                    className={controlClass}
                    value={currency}
                    onChange={e => setCurrency(e.target.value)}
                  >
                    <option value="ETB">ETB</option>
                    <option value="USD">USD</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label htmlFor="package-term" className={fieldLabel}>Billing term</label>
                <select
                  id="package-term"
                  className={controlClass}
                  value={termPreset}
                  disabled={Boolean(published)}
                  aria-describedby="billing-term-help"
                  onChange={e => setTermPreset(e.target.value)}
                >
                  {TERM_PRESETS.map(p => (
                    <option key={p.value} value={p.value}>{p.label}</option>
                  ))}
                  <option value="custom">Custom length…</option>
                </select>
                <p id="billing-term-help" className={fieldHint}>
                  {published
                    ? "Standard packages keep their published billing term."
                    : term.termMonths === 0 && term.termDays === 0
                    ? "Access never expires. Only free packages can use this."
                    : `Sellers pay once and get access for ${describeTerm(term.termMonths, term.termDays)}.`}
                </p>
              </div>

              {!published && termPreset === "custom" && (
                <div className="grid grid-cols-[1fr_9rem] gap-3 rounded-lg border border-dashed bg-muted/30 p-3">
                  <div className="space-y-2">
                    <label htmlFor="package-term-length" className={fieldLabel}>Length</label>
                    <Input
                      id="package-term-length"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={MAX_CUSTOM[customUnit]}
                      step={1}
                      required
                      value={customAmount}
                      onChange={e => setCustomAmount(Math.min(MAX_CUSTOM[customUnit], Math.max(1, Number(e.target.value) || 1)))}
                      className="h-10 bg-background tabular-nums"
                    />
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="package-term-unit" className={fieldLabel}>Unit</label>
                    <select
                      id="package-term-unit"
                      className={controlClass}
                      value={customUnit}
                      onChange={e => {
                        const unit = e.target.value as CustomUnit;
                        setCustomUnit(unit);
                        setCustomAmount(value => Math.min(value, MAX_CUSTOM[unit]));
                      }}
                    >
                      <option value="days">Days</option>
                      <option value="weeks">Weeks</option>
                      <option value="months">Months</option>
                    </select>
                  </div>
                </div>
              )}
            </FormSection>

            <FormSection
              id="package-limits-heading"
              title="Limits & availability"
              description="Control capacity and whether sellers can request it."
            >
              <div className="space-y-2 sm:max-w-xs">
                <label htmlFor="package-listings" className={fieldLabel}>Maximum product listings</label>
                <Input
                  id="package-listings"
                  name="maxListings"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={100000}
                  step={1}
                  required
                  value={listings}
                  onChange={e => setListings(e.target.value)}
                  className="h-10 tabular-nums"
                />
              </div>
              <label className="flex cursor-pointer items-center justify-between gap-4 rounded-lg border px-4 py-3 has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50">
                <span className="space-y-0.5">
                  <span className="block text-sm font-medium text-foreground">Available for new requests</span>
                  <span className={cn(fieldHint, "block")}>
                    Turn off to hide it from sellers without affecting active subscriptions.
                  </span>
                </span>
                <input
                  name="isActive"
                  type="checkbox"
                  role="switch"
                  aria-checked={isActive}
                  checked={isActive}
                  onChange={e => setIsActive(e.target.checked)}
                  className="peer sr-only"
                />
                <span
                  aria-hidden
                  className={cn(
                    "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors",
                    isActive ? "bg-primary" : "bg-input",
                  )}
                >
                  <span
                    className={cn(
                      "inline-block h-4 w-4 rounded-full bg-background shadow-sm transition-transform",
                      isActive ? "translate-x-[18px]" : "translate-x-0.5",
                    )}
                  />
                </span>
              </label>
            </FormSection>
          </div>

          {/* Live summary */}
          <aside
            aria-label="Package summary"
            className="hidden border-l bg-muted/30 px-5 py-6 lg:block"
          >
            <div className="sticky top-0 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Summary</p>
              <div className="space-y-1">
                <p className="break-words text-base font-semibold leading-snug text-foreground">
                  {name.trim() || <span className="text-muted-foreground">Untitled package</span>}
                </p>
                {description.trim() && (
                  <p className="line-clamp-3 text-xs text-muted-foreground">{description.trim()}</p>
                )}
              </div>
              <div>
                <p className="text-2xl font-semibold tracking-tight tabular-nums text-foreground">{priceLabel}</p>
                <p className={fieldHint}>
                  {effectiveTerm.termMonths === 0 && effectiveTerm.termDays === 0
                    ? "No expiry"
                    : `for ${describeTerm(effectiveTerm.termMonths, effectiveTerm.termDays)}`}
                </p>
              </div>
              <dl className="divide-y border-y">
                <SummaryRow term="Listings">
                  <span className="tabular-nums">{listings === "" ? "—" : Number(listings).toLocaleString()}</span>
                </SummaryRow>
                <SummaryRow term="Status">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5",
                      isActive ? "text-emerald-700 dark:text-emerald-400" : "text-muted-foreground",
                    )}
                  >
                    <span className={cn("h-1.5 w-1.5 rounded-full", isActive ? "bg-emerald-500" : "bg-muted-foreground")} />
                    {isActive ? "Available" : "Hidden"}
                  </span>
                </SummaryRow>
              </dl>
              <div className="space-y-2">
                <p className={fieldHint}>Marketplaces</p>
                {selectedMarkets.length === 0 ? (
                  <p className="text-xs text-muted-foreground">None selected</p>
                ) : (
                  <ul className="flex flex-wrap gap-1.5">
                    {selectedMarkets.map(slug => (
                      <li key={slug} className="rounded-full border bg-background px-2 py-0.5 text-xs text-foreground">
                        {marketNames[slug as keyof typeof marketNames] ?? label(slug)}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </aside>
        </fieldset>
      </div>

      {/* Footer */}
      <div className="space-y-3 border-t bg-background px-6 py-4">
        <ErrorMessage message={error ?? serverError ?? null} />
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
          <Button type="button" variant="outline" disabled={busy} onClick={onCancel}>
            Cancel editing
          </Button>
          <Button type="submit" disabled={busy} className="sm:min-w-32">
            {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
            {busy ? "Saving…" : "Save package"}
          </Button>
        </div>
      </div>
    </form>
  );
}
