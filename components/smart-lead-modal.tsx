"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Phone, Package, DollarSign, User, FileText, CheckCircle2, Loader2, Sparkles, MessageCircle, Globe2, Store } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
} from "@/components/ui/alert-dialog";

interface SmartLeadModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultItemRequested?: string;
  defaultAmount?: string;
  source?: "PRODUCT_INQUIRY" | "SERVICE_REQUEST" | "PACKAGE_UPGRADE" | "DIRECT_CONTACT";
  track?: "local_ecommerce" | "international_b2b" | "global";
  targetCompanyId?: string;
  b2bProductId?: string;
  localProductId?: string;
  /** Fired once the server has actually stored the lead. */
  onSuccess?: () => void;
}

export function SmartLeadModal({
  isOpen,
  onClose,
  defaultItemRequested = "",
  defaultAmount = "",
  source = "PRODUCT_INQUIRY",
  track = "local_ecommerce",
  targetCompanyId,
  b2bProductId,
  localProductId,
  onSuccess,
}: SmartLeadModalProps) {
  const { data: session } = authClient.useSession();
  const pathname = usePathname();

  // If the modal was opened against a specific product/company, the track is
  // already implied by that target and shouldn't be user-editable. Only a
  // generic, untargeted request (e.g. the dashboard's "Post Request" button)
  // needs the user to say which service it's for.
  const hasFixedTarget = !!(targetCompanyId || b2bProductId || localProductId);
  const [selectedTrack, setSelectedTrack] = useState<"local_ecommerce" | "international_b2b">(
    track === "local_ecommerce" ? "local_ecommerce" : "international_b2b"
  );

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [itemRequested, setItemRequested] = useState(defaultItemRequested);
  const [requestedAmount, setRequestedAmount] = useState(defaultAmount);

  // Prefill from the signed-in account so the request is attributable back
  // to a real registered buyer, not just whatever was typed. Still editable.
  useEffect(() => {
    if (isOpen && session?.user) {
      setName((prev) => prev || session.user.name || "");
      setEmail((prev) => prev || session.user.email || "");
    }
  }, [isOpen, session?.user]);

  useEffect(() => {
    if (isOpen) {
      setSelectedTrack(track === "local_ecommerce" ? "local_ecommerce" : "international_b2b");
    }
  }, [isOpen, track]);

  // Re-seed the item fields on every open. handleReset() clears them on close,
  // and a single instance is reused across different products, so without this
  // the modal would reopen blank or still showing the previous product.
  useEffect(() => {
    if (isOpen) {
      setItemRequested(defaultItemRequested);
      setRequestedAmount(defaultAmount);
    }
  }, [isOpen, defaultItemRequested, defaultAmount]);

  const [budget, setBudget] = useState("");
  const [notes, setNotes] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setErrorCode(null);
    setLoading(true);

    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          email: email || undefined,
          itemRequested: itemRequested || defaultItemRequested,
          requestedAmount: requestedAmount || defaultAmount,
          budget: budget || undefined,
          notes: notes || undefined,
          source,
          track: hasFixedTarget ? track : selectedTrack,
          targetCompanyId,
          b2bProductId,
          localProductId,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErrorCode(typeof data.code === "string" ? data.code : null);
        throw new Error(data.error || "Failed to submit lead inquiry.");
      }

      setSuccessMessage(data.message || "Request submitted successfully!");
      onSuccess?.();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("An unexpected error occurred.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setName("");
    setPhone("");
    setEmail("");
    setItemRequested("");
    setRequestedAmount("");
    setBudget("");
    setNotes("");
    setError(null);
    setErrorCode(null);
    setSuccessMessage(null);
    onClose();
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={(open) => !open && handleReset()}>
      <AlertDialogContent className="max-h-[calc(100dvh-1rem)] max-w-lg overflow-y-auto overscroll-contain bg-background/95 p-4 shadow-2xl backdrop-blur-lg border border-primary/20 rounded-2xl sm:max-h-[calc(100dvh-2rem)] sm:p-8">
        <AlertDialogHeader className="space-y-2 text-left">
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="max-w-full px-2.5 py-1 bg-primary/10 text-primary border-primary/20 gap-1 whitespace-normal text-left leading-tight sm:px-3">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Instant Sourcing & Lead Request
            </Badge>
          </div>
          <AlertDialogTitle className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            {source === "PACKAGE_UPGRADE" ? "Request Package Callback" : "What Item or Service Do You Need?"}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-sm text-muted-foreground">
            Provide your contact details and desired quantity. Our TradeEthiopia sourcing desk will call you directly to assist with pricing and fulfillment.
          </AlertDialogDescription>
        </AlertDialogHeader>

        {successMessage ? (
          <div className="my-6 p-6 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-4">
            <div className="w-12 h-12 bg-emerald-500/20 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h4 className="text-lg font-semibold text-emerald-800 dark:text-emerald-300">Request Received!</h4>
            <p className="text-sm text-muted-foreground">{successMessage}</p>
            <Button onClick={handleReset} className="mt-4 w-full bg-emerald-600 hover:bg-emerald-700 text-white">
              Done
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="my-2 space-y-4 sm:my-4">
            {error && (
              <div role="alert" className="space-y-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm font-medium text-destructive">
                <p>{error}</p>
                {errorCode === "AUTH_REQUIRED" && (
                  <Link
                    href={`/sign-in?callbackUrl=${encodeURIComponent(pathname || "/marketplace/b2b")}`}
                    className="inline-flex min-h-10 w-full items-center justify-center rounded-lg bg-primary px-4 py-2 text-xs font-bold text-primary-foreground sm:w-auto"
                  >
                    Sign in to continue
                  </Link>
                )}
                {(errorCode === "BUYER_POST_REQUESTS_REQUIRED" || errorCode === "BUYER_MESSAGE_ACCESS_REQUIRED" || errorCode === "RFQ_LIMIT_REACHED") && (
                  <Link
                    href="/packages?audience=buyer&track=INTERNATIONAL_B2B"
                    className="inline-flex min-h-10 w-full items-center justify-center rounded-lg bg-primary px-4 py-2 text-xs font-bold text-primary-foreground sm:w-auto"
                  >
                    View buyer packages
                  </Link>
                )}
              </div>
            )}

            {!hasFixedTarget && (
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Which service is this for? *
                </Label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedTrack("international_b2b")}
                    className={`flex items-center justify-center gap-2 rounded-lg border-2 py-2.5 text-xs font-bold transition ${
                      selectedTrack === "international_b2b"
                        ? "border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                        : "border-border text-muted-foreground hover:border-emerald-300"
                    }`}
                  >
                    <Globe2 className="w-3.5 h-3.5" /> International B2B
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedTrack("local_ecommerce")}
                    className={`flex items-center justify-center gap-2 rounded-lg border-2 py-2.5 text-xs font-bold transition ${
                      selectedTrack === "local_ecommerce"
                        ? "border-blue-500 bg-blue-500/10 text-blue-700 dark:text-blue-400"
                        : "border-border text-muted-foreground hover:border-blue-300"
                    }`}
                  >
                    <Store className="w-3.5 h-3.5" /> Local B2B
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="name" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-primary" /> Full Name *
                </Label>
                <Input
                  id="name"
                  placeholder="e.g. Abebe Bikila"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  autoComplete="name"
                  className="min-h-11 rounded-lg text-base sm:text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="phone" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-primary" /> Phone Number *
                </Label>
                <Input
                  id="phone"
                  placeholder="+251 911 223 344"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  className="min-h-11 rounded-lg text-base sm:text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="itemRequested" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5 text-primary" /> Item / Product Wanted *
                </Label>
                <Input
                  id="itemRequested"
                  placeholder="e.g. Solar Generators, Coffee Machines"
                  value={itemRequested}
                  onChange={(e) => setItemRequested(e.target.value)}
                  required
                  className="min-h-11 rounded-lg text-base sm:text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="requestedAmount" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <DollarSign className="w-3.5 h-3.5 text-primary" /> Desired Quantity / Amount *
                </Label>
                <Input
                  id="requestedAmount"
                  placeholder="e.g. 50 Units or 100,000 ETB"
                  value={requestedAmount}
                  onChange={(e) => setRequestedAmount(e.target.value)}
                  required
                  className="min-h-11 rounded-lg text-base sm:text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Email Address (Optional)
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="name@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                inputMode="email"
                className="min-h-11 rounded-lg text-base sm:text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="notes" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-primary" /> Additional Specifications / Budget
              </Label>
              <Input
                id="notes"
                placeholder="e.g. Urgent delivery required in Addis Ababa by next week"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="min-h-11 rounded-lg text-base sm:text-sm"
              />
            </div>

            <AlertDialogFooter className="mt-4 flex flex-col items-stretch gap-2 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
              <a
                href="https://wa.me/251904944444?text=Hello%20TradeEthiopia%2C%20I%20have%20an%20inquiry."
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-emerald-700 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 rounded-xl transition"
              >
                <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
              </a>

              <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:items-center">
                <Button type="button" variant="outline" onClick={handleReset} disabled={loading} className="min-h-11 w-full sm:w-auto">
                  Cancel
                </Button>
                <Button type="submit" disabled={loading} className="min-h-11 w-full bg-primary px-4 font-semibold text-primary-foreground hover:bg-primary/90 sm:w-auto sm:px-6">
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Submitting...
                    </>
                  ) : (
                    "Submit Request"
                  )}
                </Button>
              </div>
            </AlertDialogFooter>
          </form>
        )}
      </AlertDialogContent>
    </AlertDialog>
  );
}
