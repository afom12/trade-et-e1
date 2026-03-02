"use client";

import { useEffect } from "react";

import { toast } from "@/hooks/use-toast";

const PENDING_IMPERSONATION_TOAST_KEY = "pending-impersonation-toast";

export function setPendingImpersonationToast(type: "started" | "stopped") {
  sessionStorage.setItem(PENDING_IMPERSONATION_TOAST_KEY, type);
}

export function ImpersonationToastHydrator() {
  useEffect(() => {
    const pending = sessionStorage.getItem(PENDING_IMPERSONATION_TOAST_KEY);
    if (!pending) return;

    sessionStorage.removeItem(PENDING_IMPERSONATION_TOAST_KEY);

    if (pending === "started") {
      toast({
        title: "Impersonation started",
        description: "You are now acting as the selected user.",
      });
      return;
    }

    if (pending === "stopped") {
      toast({
        title: "Impersonation stopped",
        description: "You are back to your original admin session.",
      });
    }
  }, []);

  return null;
}
