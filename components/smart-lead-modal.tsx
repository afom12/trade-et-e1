"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Phone,
  Package,
  DollarSign,
  User,
  FileText,
  CheckCircle2,
  Loader2,
  Sparkles,
  MessageCircle,
  Globe2,
  Store,
  X,
  Mail,
} from "lucide-react";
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
import { savePendingContact } from "@/lib/pending-contact";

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
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const pathname = usePathname();
  // Sign-in returns to this exact page, filters included. The modal renders
  // only after a click, so reading the browser address here is safe.
  const returnPath = typeof window !== "undefined"
    ? `${window.location.pathname}${window.location.search}`
    : pathname || "/marketplace/b2b";
  // Remembered while the visitor signs in, so this window reopens on return.
  const rememberContact = () => savePendingContact(
    { defaultItemRequested, defaultAmount, source, track, targetCompanyId, b2bProductId, localProductId },
    returnPath,
  );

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
      <AlertDialogContent className="bg-white border-slate-200/80">
        {/* Top-Right Dismiss Button */}
        <button
          type="button"
          onClick={handleReset}
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition active:scale-95 z-20"
          aria-label="Close modal"
        >
          <X className="h-4.5 w-4.5" />
        </button>

        <AlertDialogHeader className="space-y-2 text-left pr-8">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10.5px] font-bold tracking-wide uppercase bg-emerald-50 text-emerald-700 border border-emerald-200/60">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Instant Sourcing Request
            </span>
          </div>
          <AlertDialogTitle className="text-xl sm:text-2xl font-black tracking-tight text-[#0c244b]">
            {source === "PACKAGE_UPGRADE" ? "Request Package Callback" : "What Item or Service Do You Need?"}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-xs sm:text-sm text-slate-500 leading-relaxed">
            Provide your details and requirements. TradeEthiopia&apos;s sourcing desk will contact you directly to assist with pricing and fulfillment.
          </AlertDialogDescription>
        </AlertDialogHeader>

        {sessionPending ? (
          <div className="flex min-h-48 items-center justify-center" aria-label="Checking account">
            <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
          </div>
        ) : !session?.user ? (
          <div className="my-6 space-y-4 rounded-xl border border-amber-200 bg-amber-50 p-5 text-center">
            <User className="mx-auto h-10 w-10 text-amber-600" />
            <div className="space-y-1">
              <h4 className="font-bold text-slate-900">An account is required</h4>
              <p className="text-sm text-slate-600">
                Sign up or sign in so suppliers can reply through your verified TradeEthiopia inbox.
              </p>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <Button asChild className="bg-emerald-600 text-white hover:bg-emerald-700">
                <Link href={`/sign-in?tab=signup&callbackUrl=${encodeURIComponent(returnPath)}`} onClick={rememberContact}>
                  Create account
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href={`/sign-in?callbackUrl=${encodeURIComponent(returnPath)}`} onClick={rememberContact}>
                  Sign in
                </Link>
              </Button>
            </div>
          </div>
        ) : successMessage ? (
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
          <form onSubmit={handleSubmit} className="my-2 space-y-4 sm:my-3">
            {error && (
              <div role="alert" className="space-y-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm font-medium text-destructive">
                <p>{error}</p>
                {errorCode === "AUTH_REQUIRED" && (
                  <Link
                    href={`/sign-in?callbackUrl=${encodeURIComponent(returnPath)}`}
                    onClick={rememberContact}
                    className="inline-flex min-h-10 w-full items-center justify-center rounded-lg bg-primary px-4 py-2 text-xs font-bold text-primary-foreground sm:w-auto"
                  >
                    Sign in to continue
                  </Link>
                )}
              </div>
            )}

            {!hasFixedTarget && (
              <div className="space-y-1.5">
                <Label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Which service is this for? *
                </Label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedTrack("international_b2b")}
                    className={`flex items-center justify-center gap-2 rounded-xl border-2 py-2.5 px-2 text-xs font-bold transition ${
                      selectedTrack === "international_b2b"
                        ? "border-emerald-600 bg-emerald-50 text-emerald-700 shadow-xs"
                        : "border-slate-200 text-slate-600 hover:border-emerald-300 hover:bg-slate-50"
                    }`}
                  >
                    <Globe2 className="w-3.5 h-3.5 text-emerald-600" /> International B2B
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedTrack("local_ecommerce")}
                    className={`flex items-center justify-center gap-2 rounded-xl border-2 py-2.5 px-2 text-xs font-bold transition ${
                      selectedTrack === "local_ecommerce"
                        ? "border-emerald-600 bg-emerald-50 text-emerald-700 shadow-xs"
                        : "border-slate-200 text-slate-600 hover:border-emerald-300 hover:bg-slate-50"
                    }`}
                  >
                    <Store className="w-3.5 h-3.5 text-emerald-600" /> Local B2B
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <Label htmlFor="name" className="text-[11px] font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-emerald-600" /> Full Name *
                </Label>
                <Input
                  id="name"
                  placeholder="e.g. Abebe Bikila"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  autoComplete="name"
                  className="min-h-11 rounded-xl border-slate-200 bg-slate-50/70 px-3.5 text-sm transition focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="phone" className="text-[11px] font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-emerald-600" /> Phone Number *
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
                  className="min-h-11 rounded-xl border-slate-200 bg-slate-50/70 px-3.5 text-sm transition focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <Label htmlFor="itemRequested" className="text-[11px] font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5 text-emerald-600" /> Item / Product Wanted *
                </Label>
                <Input
                  id="itemRequested"
                  placeholder="e.g. Solar Generators, Coffee Machines"
                  value={itemRequested}
                  onChange={(e) => setItemRequested(e.target.value)}
                  required
                  className="min-h-11 rounded-xl border-slate-200 bg-slate-50/70 px-3.5 text-sm transition focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="requestedAmount" className="text-[11px] font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                  <DollarSign className="w-3.5 h-3.5 text-emerald-600" /> Desired Quantity / Amount *
                </Label>
                <Input
                  id="requestedAmount"
                  placeholder="e.g. 50 Units or 100,000 ETB"
                  value={requestedAmount}
                  onChange={(e) => setRequestedAmount(e.target.value)}
                  required
                  className="min-h-11 rounded-xl border-slate-200 bg-slate-50/70 px-3.5 text-sm transition focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-[11px] font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-slate-400" /> Email Address (Optional)
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="name@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                inputMode="email"
                className="min-h-11 rounded-xl border-slate-200 bg-slate-50/70 px-3.5 text-sm transition focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="notes" className="text-[11px] font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-emerald-600" /> Additional Specifications / Budget (Optional)
              </Label>
              <Input
                id="notes"
                placeholder="e.g. Delivery needed in Addis Ababa by next week"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="min-h-11 rounded-xl border-slate-200 bg-slate-50/70 px-3.5 text-sm transition focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
              />
            </div>

            <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col gap-3">
              <div className="flex flex-col-reverse sm:flex-row items-center gap-2.5">
                <a
                  href="https://wa.me/251904944444?text=Hello%20TradeEthiopia%2C%20I%20have%20an%20inquiry."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 h-11 px-3.5 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 rounded-xl transition"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-600" /> Chat on WhatsApp
                </a>

                <div className="flex items-center gap-2 w-full sm:w-auto sm:ml-auto">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleReset}
                    disabled={loading}
                    className="min-h-11 flex-1 sm:flex-initial rounded-xl border-slate-200 text-slate-700 hover:bg-slate-100"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={loading}
                    className="min-h-11 flex-1 sm:flex-initial rounded-xl bg-[#1a6b3c] hover:bg-[#15572f] text-white font-bold px-6 shadow-md shadow-emerald-900/10 transition active:scale-98"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Submitting...
                      </>
                    ) : (
                      "Submit Request"
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </form>
        )}
      </AlertDialogContent>
    </AlertDialog>
  );
}
