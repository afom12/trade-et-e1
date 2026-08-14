"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const WhatsAppFloatingButton = dynamic(() =>
  import("@/components/whatsapp-floating-button").then(
    (module) => module.WhatsAppFloatingButton,
  ),
);

export function DeferredWhatsAppButton() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const idleApi = window as unknown as {
      requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (idleApi.requestIdleCallback) {
      const idleId = idleApi.requestIdleCallback(() => setReady(true), { timeout: 3000 });
      return () => idleApi.cancelIdleCallback?.(idleId);
    }

    const timerId = window.setTimeout(() => setReady(true), 1500);
    return () => window.clearTimeout(timerId);
  }, []);

  return ready ? <WhatsAppFloatingButton /> : null;
}
