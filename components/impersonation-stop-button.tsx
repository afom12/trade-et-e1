"use client";

import { useState } from "react";
import { Loader2, ShieldX } from "lucide-react";

import { Button } from "@/components/ui/button";
import { setPendingImpersonationToast } from "@/components/impersonation-toast-hydrator";
import { toast } from "@/hooks/use-toast";
import { authClient } from "@/lib/auth-client";

export function ImpersonationStopButton() {
  const { data: session } = authClient.useSession();
  const [isStopping, setIsStopping] = useState(false);

  const isImpersonating = Boolean((session as { session?: { impersonatedBy?: string | null } } | null)?.session?.impersonatedBy);

  if (!isImpersonating) {
    return null;
  }

  async function handleStopImpersonation() {
    setIsStopping(true);
    try {
      const result = await authClient.admin.stopImpersonating();
      if (result?.error) {
        toast({
          title: "Failed to stop impersonation",
          description: result.error.message || "Please try again.",
          variant: "destructive",
        });
        setIsStopping(false);
        return;
      }

      setPendingImpersonationToast("stopped");
      window.location.reload();
    } catch {
      toast({
        title: "Failed to stop impersonation",
        description: "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsStopping(false);
    }
  }

  return (
    <div className="fixed right-4 top-4 z-[100]">
      <Button className="shadow-md" disabled={isStopping} onClick={handleStopImpersonation} variant="destructive">
        {isStopping ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldX className="h-4 w-4" />}
        Stop Impersonation
      </Button>
    </div>
  );
}
