"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Check, Gift, Loader2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { marketplaces, type Marketplace } from "@/lib/new-pkgcontroller/policy";
import {
  DEFAULT_TRIAL_SETTINGS,
  TRIAL_LIMITS,
  isValidTrialRule,
  trialLengthLabel,
  type TrialRule,
  type TrialSettings,
} from "@/lib/seller-trial";
import { trialCardSummary } from "@/lib/seller-onboarding-trial";
import { marketNames } from "./shared";

const DAY_PRESETS = [7, 30, 90, 180, 365] as const;

type Draft = Record<Marketplace, { enabled: boolean; days: string; posts: string }>;

const toDraft = (settings: TrialSettings): Draft =>
  Object.fromEntries(
    marketplaces.map((marketplace) => {
      const rule = settings[marketplace];
      return [marketplace, { enabled: rule.enabled, days: String(rule.days), posts: String(rule.posts) }];
    }),
  ) as Draft;

const toRule = (row: Draft[Marketplace]): TrialRule => ({ enabled: row.enabled, days: Number(row.days), posts: Number(row.posts) });

/**
 * Package Manager → Free trial. Admins switch the trial on or off per
 * marketplace and set its length and posts. Saved settings apply to every
 * seller at once, including those already in their trial.
 */
export function TrialSettingsPanel({ revision }: { revision: number }) {
  const [saved, setSaved] = useState<TrialSettings | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [savedAt, setSavedAt] = useState<Partial<Record<Marketplace, string>>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  useEffect(() => {
    let live = true;
    setLoading(true);
    fetch("/api/admin/seller-trial", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json().catch(() => null);
        if (!response.ok) throw new Error(data?.error ?? "Couldn't load the trial settings.");
        return data as { settings: TrialSettings; saved: Record<string, { updatedAt: string }> };
      })
      .then((data) => {
        if (!live) return;
        setSaved(data.settings);
        setDraft(toDraft(data.settings));
        setSavedAt(Object.fromEntries(Object.entries(data.saved ?? {}).map(([key, value]) => [key, value.updatedAt])));
      })
      .catch((error: Error) => live && setMessage({ tone: "error", text: error.message }))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [revision]);

  const rules = useMemo(
    () => (draft ? (Object.fromEntries(marketplaces.map((m) => [m, toRule(draft[m])])) as TrialSettings) : null),
    [draft],
  );
  const invalid = rules ? marketplaces.filter((m) => !isValidTrialRule(rules[m])) : [];
  const changed = rules && saved
    ? marketplaces.filter((m) => {
        const a = rules[m];
        const b = saved[m];
        return a.enabled !== b.enabled || a.days !== b.days || a.posts !== b.posts;
      })
    : [];
  // Changes that take something away from sellers who are in their trial now.
  const reductions = rules && saved
    ? changed.filter((m) => saved[m].enabled && (!rules[m].enabled || rules[m].days < saved[m].days || rules[m].posts < saved[m].posts))
    : [];

  const update = (marketplace: Marketplace, patch: Partial<Draft[Marketplace]>) => {
    setMessage(null);
    setDraft((current) => (current ? { ...current, [marketplace]: { ...current[marketplace], ...patch } } : current));
  };

  const save = async () => {
    if (!rules || invalid.length || !changed.length) return;
    setSaving(true);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/seller-trial", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rules: changed.map((marketplace) => ({ marketplace, ...rules[marketplace] })) }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error ?? "Couldn't save the trial settings.");
      setSaved(data.settings);
      setDraft(toDraft(data.settings));
      const now = new Date().toISOString();
      setSavedAt((current) => ({ ...current, ...Object.fromEntries(changed.map((m) => [m, now])) }));
      setMessage({ tone: "ok", text: "Saved. Every seller's trial uses the new settings from now on." });
    } catch (error) {
      setMessage({ tone: "error", text: error instanceof Error ? error.message : "Couldn't save the trial settings." });
    } finally {
      setSaving(false);
    }
  };

  if (loading && !draft) {
    return (
      <div className="flex items-center gap-2 py-12 text-sm text-muted-foreground" role="status">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Loading trial settings…
      </div>
    );
  }
  if (!draft || !rules) {
    return <p role="alert" className="py-12 text-sm text-red-600">{message?.text ?? "Couldn't load the trial settings."}</p>;
  }

  return (
    <Card>
      <CardHeader className="space-y-1.5">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Gift className="h-5 w-5 text-emerald-600" aria-hidden /> Free trial for new sellers
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          The trial lets a new seller post without paying. It starts when their seller account is created and only unlocks
          posting. Changes apply to <strong>every seller right away</strong>, including those already in their trial.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="divide-y rounded-xl border">
          {marketplaces.map((marketplace) => {
            const row = draft[marketplace];
            const rule = rules[marketplace];
            const valid = isValidTrialRule(rule);
            const isDefault =
              rule.enabled === DEFAULT_TRIAL_SETTINGS[marketplace].enabled &&
              rule.days === DEFAULT_TRIAL_SETTINGS[marketplace].days &&
              rule.posts === DEFAULT_TRIAL_SETTINGS[marketplace].posts;
            const id = `trial-${marketplace}`;
            return (
              <section key={marketplace} aria-labelledby={`${id}-name`} className="grid gap-3 p-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,2fr)] lg:items-start">
                <div className="flex items-start justify-between gap-3 lg:block">
                  <div>
                    <h3 id={`${id}-name`} className="font-semibold">{marketNames[marketplace] ?? marketplace}</h3>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {row.enabled
                        ? valid
                          ? trialCardSummary(rule)
                          : "Fix the values to see the preview."
                        : "No free trial: sellers need a package to post."}
                    </p>
                    {savedAt[marketplace] && (
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        Last saved {new Date(savedAt[marketplace]!).toLocaleString()}
                      </p>
                    )}
                  </div>
                  <label className="mt-0 flex shrink-0 cursor-pointer items-center gap-2 text-sm font-medium lg:mt-3">
                    <input
                      type="checkbox"
                      checked={row.enabled}
                      onChange={(event) => update(marketplace, { enabled: event.target.checked })}
                      className="h-4 w-4 cursor-pointer accent-emerald-600"
                    />
                    Offered
                  </label>
                </div>

                <div className={`grid gap-3 sm:grid-cols-2 ${row.enabled ? "" : "opacity-50"}`}>
                  <div className="space-y-1.5">
                    <label htmlFor={`${id}-days`} className="text-xs font-semibold">Length (days)</label>
                    <Input
                      id={`${id}-days`}
                      type="number"
                      inputMode="numeric"
                      min={TRIAL_LIMITS.minDays}
                      max={TRIAL_LIMITS.maxDays}
                      value={row.days}
                      disabled={!row.enabled}
                      onChange={(event) => update(marketplace, { days: event.target.value })}
                      aria-invalid={!Number.isInteger(rule.days) || rule.days < TRIAL_LIMITS.minDays || rule.days > TRIAL_LIMITS.maxDays}
                    />
                    <div className="flex flex-wrap gap-1">
                      {DAY_PRESETS.map((days) => (
                        <button
                          key={days}
                          type="button"
                          disabled={!row.enabled}
                          onClick={() => update(marketplace, { days: String(days) })}
                          className={`rounded-full border px-2 py-0.5 text-[11px] font-medium transition-colors disabled:cursor-not-allowed ${
                            rule.days === days ? "border-emerald-600 bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300" : "hover:bg-muted"
                          }`}
                        >
                          {trialLengthLabel(days)}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor={`${id}-posts`} className="text-xs font-semibold">Free posts</label>
                    <Input
                      id={`${id}-posts`}
                      type="number"
                      inputMode="numeric"
                      min={TRIAL_LIMITS.minPosts}
                      max={TRIAL_LIMITS.maxPosts}
                      value={row.posts}
                      disabled={!row.enabled}
                      onChange={(event) => update(marketplace, { posts: event.target.value })}
                      aria-invalid={!Number.isInteger(rule.posts) || rule.posts < TRIAL_LIMITS.minPosts || rule.posts > TRIAL_LIMITS.maxPosts}
                    />
                    <p className="text-[11px] text-muted-foreground">
                      {TRIAL_LIMITS.minPosts}–{TRIAL_LIMITS.maxPosts} posts; {TRIAL_LIMITS.minDays}–{TRIAL_LIMITS.maxDays} days.
                    </p>
                    {!isDefault && (
                      <button
                        type="button"
                        onClick={() => update(marketplace, toDraft(DEFAULT_TRIAL_SETTINGS)[marketplace])}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
                      >
                        <RotateCcw className="h-3 w-3" aria-hidden /> Use default ({DEFAULT_TRIAL_SETTINGS[marketplace].enabled ? trialCardSummary(DEFAULT_TRIAL_SETTINGS[marketplace]) : "off"})
                      </button>
                    )}
                  </div>
                </div>
              </section>
            );
          })}
        </div>

        {invalid.length > 0 && (
          <p role="alert" className="text-sm text-red-600">
            Check {invalid.map((m) => marketNames[m] ?? m).join(", ")}: days must be {TRIAL_LIMITS.minDays}–{TRIAL_LIMITS.maxDays} and posts {TRIAL_LIMITS.minPosts}–{TRIAL_LIMITS.maxPosts}, in whole numbers.
          </p>
        )}
        {reductions.length > 0 && invalid.length === 0 && (
          <p role="status" className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            Saving shortens or ends the trial on {reductions.map((m) => marketNames[m] ?? m).join(", ")} for sellers who are in it now.
            Their existing posts stay up.
          </p>
        )}
        {message && (
          <p role={message.tone === "error" ? "alert" : "status"} className={`flex items-center gap-1.5 text-sm ${message.tone === "error" ? "text-red-600" : "text-emerald-700 dark:text-emerald-400"}`}>
            {message.tone === "ok" && <Check className="h-4 w-4" aria-hidden />}
            {message.text}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={saving || changed.length === 0}
            onClick={() => saved && setDraft(toDraft(saved))}
          >
            Discard changes
          </Button>
          <Button type="button" disabled={saving || changed.length === 0 || invalid.length > 0} onClick={() => void save()}>
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />}
            {changed.length === 0 ? "No changes" : `Save ${changed.length} ${changed.length === 1 ? "change" : "changes"}`}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
