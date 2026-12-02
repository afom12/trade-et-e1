"use client";

import { useEffect, useState } from "react";
import { DEFAULT_TRIAL_SETTINGS, normalizeTrialSettings, type TrialRule, type TrialSettings } from "@/lib/seller-trial";

let pending: Promise<TrialSettings> | null = null;

/** Loads the trial settings once per page; later callers share the same request. */
function loadTrialSettings(): Promise<TrialSettings> {
  pending ??= fetch("/api/seller-trial")
    .then((response) => (response.ok ? response.json() : null))
    .then((data: { settings?: Record<string, Partial<TrialRule>> } | null) =>
      data?.settings
        ? normalizeTrialSettings(Object.entries(data.settings).map(([marketplace, rule]) => ({ marketplace, ...rule })))
        : DEFAULT_TRIAL_SETTINGS,
    )
    .catch(() => {
      pending = null;
      return DEFAULT_TRIAL_SETTINGS;
    });
  return pending;
}

/**
 * The admin's free trial settings for browser screens (Sell journey,
 * onboarding). Shows the defaults until the settings arrive. Pass
 * `enabled = false` to skip loading, e.g. while a dialog is closed.
 */
export function useTrialSettings(enabled = true): TrialSettings {
  const [settings, setSettings] = useState<TrialSettings>(DEFAULT_TRIAL_SETTINGS);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    void loadTrialSettings().then((loaded) => {
      if (live) setSettings(loaded);
    });
    return () => {
      live = false;
    };
  }, [enabled]);
  return settings;
}
