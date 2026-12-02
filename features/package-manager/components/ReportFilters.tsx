"use client";

import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { marketplaces, type Marketplace } from "@/lib/new-pkgcontroller/policy";
import { marketNames, selectClass, term, type Plan } from "../shared";

export interface ReportFilterValues {
  from: string;
  to: string;
  marketplace: Marketplace | "";
  planId: string;
  currency: string;
}

interface ReportFiltersProps extends ReportFilterValues {
  onReset: () => void;
  plans: Plan[];
  plansLoading: boolean;
  plansError: string | null;
  busy: boolean;
  onApply: (filters: ReportFilterValues) => void;
}

export function ReportFilters({
  onReset,
  plans,
  plansLoading,
  plansError,
  busy,
  onApply,
  ...initial
}: ReportFiltersProps) {
  // Controlled draft so the package choice is never dropped while the select is disabled.
  const [draft, setDraft] = useState<ReportFilterValues>(initial);
  const marketPlans = draft.marketplace ? plans.filter(plan => plan.marketplaces.includes(draft.marketplace as Marketplace)) : [];

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onApply(draft);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-3 rounded-xl border bg-card p-4">
      <label className="space-y-1 text-sm">
        From (UTC)
        <Input name="from" type="date" required value={draft.from} onChange={e => setDraft({ ...draft, from: e.target.value })} />
      </label>
      <label className="space-y-1 text-sm">
        Through (UTC)
        <Input name="to" type="date" required value={draft.to} onChange={e => setDraft({ ...draft, to: e.target.value })} />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Marketplace
        <select
          name="marketplace"
          aria-label="Marketplace"
          className={selectClass}
          value={draft.marketplace}
          // Changing marketplace clears the package, since packages are listed per marketplace.
          onChange={e => setDraft({ ...draft, marketplace: e.target.value as Marketplace | "", planId: "" })}
        >
          <option value="">All marketplaces</option>
          {marketplaces.map(market => (
            <option key={market} value={market}>{marketNames[market]}</option>
          ))}
        </select>
      </label>
      <label className="flex max-w-full flex-col gap-1 text-sm">
        Package
        <select
          name="planId"
          // Explicit names: a select nested in its label would otherwise be
          // announced with its current option ("Package Select a marketplace first").
          aria-label="Package"
          className={`${selectClass} max-w-full sm:max-w-xs`}
          value={draft.planId}
          disabled={!draft.marketplace || plansLoading || Boolean(plansError)}
          onChange={e => setDraft({ ...draft, planId: e.target.value })}
        >
          <option value="">
            {!draft.marketplace ? "Select a marketplace first" : plansLoading ? "Loading packages…" : "All packages"}
          </option>
          {marketPlans.map(plan => (
            <option key={plan.id} value={plan.id}>
              {plan.name} · {term(plan.termMonths, plan.termDays)} · {plan.currency}
              {!plan.isActive ? " (archived)" : ""}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Currency
        <select name="currency" aria-label="Currency" className={selectClass} value={draft.currency} onChange={e => setDraft({ ...draft, currency: e.target.value })}>
          <option value="">All currencies</option>
          <option value="ETB">ETB</option>
          <option value="USD">USD</option>
        </select>
      </label>
      <Button type="button" variant="outline" disabled={busy} onClick={onReset}>Reset filters</Button>
      <Button type="submit" disabled={busy}>
        Apply filters
      </Button>
    </form>
  );
}
