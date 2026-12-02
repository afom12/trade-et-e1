"use client";

import { Pencil, Trash2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { label, marketNames, money, Status, term, type Plan } from "../shared";

export interface PackageOffer {
  plan?: Plan;
  defaultPlan: {
    slug: string;
    name: string;
    description: string;
    price: number;
    currency: "ETB" | "USD";
    termMonths: number;
    maxListings: number;
    marketplaces: readonly string[];
  };
}

export interface PackageGroupData {
  description?: string;
  slug: string;
  name: string;
  offers: PackageOffer[];
}

interface PackageCardProps {
  group: PackageGroupData;
  showArchived: boolean;
  customOffers: Plan[];
  busy: boolean;
  editorOpen: boolean;
  onCreate: (groupSlug: string) => void;
  onEdit: (plan: Plan) => void;
  onArchive: (plan: Plan) => void;
  onRestore: (plan: Plan) => void;
  onEditSection?: () => void;
  onDeleteSection?: () => void;
}

export function PackageCard({
  group,
  showArchived,
  customOffers,
  busy,
  editorOpen,
  onCreate,
  onEdit,
  onArchive,
  onRestore,
  onEditSection,
  onDeleteSection,
}: PackageCardProps) {
  const visibleOffers = group.offers.filter(({ plan }) => showArchived || !plan || plan.isActive);
  const hasOffers = visibleOffers.length > 0 || customOffers.length > 0;

  return (
    <Card aria-label={group.name + " package"}>
      <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
        <div>
          <CardTitle>{group.name}</CardTitle>
          <p className="text-sm text-muted-foreground">
            {group.description ?? group.offers[0]?.plan?.description ?? group.offers[0]?.defaultPlan.description}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            size="sm"
            variant="outline"
            disabled={busy}
            aria-label={"Create " + group.name + " package"}
            onClick={() => onCreate(group.slug)}
          >
            <Plus className="mr-1 h-3.5 w-3.5" />
            Create package
          </Button>
          {onEditSection && (
            <Button
              size="sm"
              variant="ghost"
              className="text-muted-foreground hover:bg-muted hover:text-foreground"
              disabled={busy}
              aria-label={"Edit " + group.name}
              title={"Edit " + group.name}
              onClick={onEditSection}
            >
              <Pencil className="h-4 w-4" />
            </Button>
          )}
          {onDeleteSection && (
            <Button
              size="sm"
              variant="ghost"
              className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
              disabled={busy}
              aria-label={"Delete " + group.name}
              title={"Delete " + group.name}
              onClick={onDeleteSection}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {!hasOffers && (
          <p className="py-6 text-center text-xs text-muted-foreground">
            No active billing options. Use Create to add a package, or enable Show archived to restore deleted options.
          </p>
        )}
        {visibleOffers.map(({ plan, defaultPlan }) => (
          <div key={defaultPlan.slug} className="space-y-3 rounded-lg border p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium">{term(defaultPlan.termMonths)}</span>
              <strong>
                {money(plan?.price ?? defaultPlan.price, plan?.currency ?? defaultPlan.currency)}
              </strong>
            </div>
            {plan ? (
              <>
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span>{plan.maxListings} product listings</span>
                  <Status value={plan.isActive ? "ACTIVE" : "ARCHIVED"} />
                </div>
                <details className="text-xs">
                  <summary className="cursor-pointer text-primary">
                    {plan.services.length} services / {plan._count?.subscriptions ?? 0} subscriptions
                  </summary>
                  <p className="mt-2 text-muted-foreground">
                    {plan.marketplaces.map(m => marketNames[m]).join(", ")}
                  </p>
                  <ul className="mt-2 space-y-1">
                    {plan.services.map(s => (
                      <li key={s}>{label(s)}</li>
                    ))}
                  </ul>
                </details>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy || editorOpen}
                    aria-label={"Edit " + group.name + " " + term(plan.termMonths, plan.termDays)}
                    onClick={() => onEdit(plan)}
                  >
                    <Pencil className="mr-1 h-3 w-3" />
                    Edit
                  </Button>
                  {plan.isActive ? (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy || editorOpen}
                      aria-label={"Delete " + group.name + " " + term(plan.termMonths, plan.termDays)}
                      onClick={() => onArchive(plan)}
                    >
                      <Trash2 className="mr-1 h-3 w-3" />
                      Archive
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy || editorOpen}
                      aria-label={"Restore " + group.name + " " + term(plan.termMonths, plan.termDays)}
                      onClick={() => onRestore(plan)}
                    >
                      Restore
                    </Button>
                  )}
                </div>
              </>
            ) : (
              <p className="text-xs text-muted-foreground">
                Not configured. Set up missing plans to enable this billing option.
              </p>
            )}
          </div>
        ))}
        {customOffers.map(plan => (
          <article key={plan.id} aria-label={plan.name + " package"} className="space-y-3 rounded-lg border p-3">
            <div>
              <h3 className="font-semibold">{plan.name}</h3>
              <p className="text-sm text-muted-foreground">{plan.description}</p>
            </div>
            <div className="space-y-3">
              <p className="font-semibold">{money(plan.price, plan.currency)} / {term(plan.termMonths, plan.termDays)}</p>
              <p className="text-sm">{plan.marketplaces.map(m => marketNames[m]).join(", ")}</p>
              <p className="text-sm">{plan.maxListings} product listings</p>
              <Status value={plan.isActive ? "ACTIVE" : "ARCHIVED"} />
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={busy || editorOpen}
                  onClick={() => onEdit(plan)}
                >
                  Edit
                </Button>
                {plan.isActive ? (
                  <Button
                    variant="destructive"
                    size="sm"
                    disabled={busy || editorOpen}
                    aria-label="Delete"
                    onClick={() => onArchive(plan)}
                  >
                    <Trash2 className="mr-1 h-3 w-3" />
                    Archive
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={busy || editorOpen}
                    onClick={() => onRestore(plan)}
                  >
                    Restore
                  </Button>
                )}
              </div>
            </div>
          </article>
        ))}
      </CardContent>
    </Card>
  );
}
