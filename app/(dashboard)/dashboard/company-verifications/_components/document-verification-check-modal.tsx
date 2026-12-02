"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Loader2, ShieldCheck, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";

type DocumentVerificationCheckModalProps = {
  documentId: string;
  documentName: string;
  fileUrl: string;
  mimeType: string | null;
  initialCheck?: {
    result: "PASS" | "FAIL" | "WARNING";
    score?: string;
    details?: string;
  };
};

export function DocumentVerificationCheckModal({
  documentId,
  documentName,
  fileUrl,
  mimeType,
  initialCheck,
}: DocumentVerificationCheckModalProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<"PASS" | "FAIL" | "WARNING">(initialCheck?.result ?? "WARNING");
  const [score, setScore] = useState(initialCheck?.score ?? "");
  const [details, setDetails] = useState(initialCheck?.details ?? "");
  const [isSubmitting, setIsSubmitting] = useState(false);

  function applyInitialValues() {
    setResult(initialCheck?.result ?? "WARNING");
    setScore(initialCheck?.score ?? "");
    setDetails(initialCheck?.details ?? "");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);

    try {
      const response = await fetch(`/api/admin/company-documents/${documentId}/verification-check`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          result,
          score,
          details,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        toast({
          title: "Save failed",
          description: payload.error ?? "Failed to save verification check.",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Check saved",
        description: "Verification check has been added to this document.",
      });
      setOpen(false);
      applyInitialValues();
      router.refresh();
    } catch {
      toast({
        title: "Save failed",
        description: "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <Button
        onClick={() => {
          applyInitialValues();
          setOpen(true);
        }}
        size="sm"
        type="button"
        variant="outline"
      >
        <ShieldCheck className="h-4 w-4" />
        Verify
      </Button>

      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-6xl rounded-2xl border border-slate-300/70 bg-white shadow-xl dark:border-white/10 dark:bg-[#0f172a]">
            <div className="flex items-center justify-between border-b border-slate-300/70 p-4 dark:border-white/10">
              <div>
                <h2 className="text-lg font-semibold">Document Verification Check</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">{documentName}</p>
              </div>
              <button
                aria-label="Close verification check modal"
                className="rounded-md p-1 text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10"
                onClick={() => setOpen(false)}
                type="button"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid gap-4 p-4 md:grid-cols-[360px_1fr]">
              <form className="space-y-4 rounded-xl border border-slate-200 p-4 dark:border-white/10" onSubmit={handleSubmit}>
                <div className="space-y-2">
                  <Label htmlFor={`check-result-${documentId}`}>Result</Label>
                  <select
                    className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm dark:border-white/20 dark:bg-white/5"
                    id={`check-result-${documentId}`}
                    onChange={(event) => setResult(event.target.value as "PASS" | "FAIL" | "WARNING")}
                    value={result}
                  >
                    <option value="PASS">PASS</option>
                    <option value="WARNING">WARNING</option>
                    <option value="FAIL">FAIL</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor={`check-score-${documentId}`}>Score (1 - 10)</Label>
                  <Input
                    id={`check-score-${documentId}`}
                    max="10"
                    min="1"
                    onChange={(event) => setScore(event.target.value)}
                    placeholder="e.g. 8.5"
                    step="0.1"
                    type="number"
                    value={score}
                  />
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Stored internally as normalized value (score / 10).
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor={`check-details-${documentId}`}>Details</Label>
                  <textarea
                    className="min-h-32 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-white/20 dark:bg-white/5"
                    id={`check-details-${documentId}`}
                    onChange={(event) => setDetails(event.target.value)}
                    placeholder="Write review notes and findings..."
                    value={details}
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <Button onClick={() => setOpen(false)} type="button" variant="outline">
                    Cancel
                  </Button>
                  <Button disabled={isSubmitting} type="submit">
                    {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                    Save Check
                  </Button>
                </div>
              </form>

              <div className="space-y-3 rounded-xl border border-slate-200 p-4 dark:border-white/10">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">Document Preview</p>
                  <a
                    className="inline-flex items-center gap-1 text-xs text-slate-600 hover:underline dark:text-slate-300"
                    href={fileUrl}
                    rel="noreferrer"
                    target="_blank"
                  >
                    Open in new tab
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
                <div className="h-[60vh] overflow-hidden rounded-lg border border-slate-200 bg-slate-50 dark:border-white/10 dark:bg-white/5">
                  {mimeType?.startsWith("image/") ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img alt={documentName} className="h-full w-full object-contain" src={fileUrl} />
                  ) : (
                    <iframe className="h-full w-full" src={fileUrl} title={documentName} />
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
