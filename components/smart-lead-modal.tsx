"use client";

import { useState } from "react";
import { Phone, Package, DollarSign, User, FileText, CheckCircle2, Loader2, Sparkles, MessageCircle } from "lucide-react";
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
}

export function SmartLeadModal({
  isOpen,
  onClose,
  defaultItemRequested = "",
  defaultAmount = "",
  source = "PRODUCT_INQUIRY",
}: SmartLeadModalProps) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [itemRequested, setItemRequested] = useState(defaultItemRequested);
  const [requestedAmount, setRequestedAmount] = useState(defaultAmount);
  const [budget, setBudget] = useState("");
  const [notes, setNotes] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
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
          track: "local_ecommerce",
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to submit lead inquiry.");
      }

      setSuccessMessage(data.message || "Request submitted successfully!");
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
    setSuccessMessage(null);
    onClose();
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={(open) => !open && handleReset()}>
      <AlertDialogContent className="max-w-lg bg-background/95 backdrop-blur-lg border border-primary/20 shadow-2xl rounded-2xl p-6 sm:p-8">
        <AlertDialogHeader className="space-y-2">
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="px-3 py-1 bg-primary/10 text-primary border-primary/20 gap-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Instant Sourcing & Lead Request
            </Badge>
          </div>
          <AlertDialogTitle className="text-2xl font-bold tracking-tight text-foreground">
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
          <form onSubmit={handleSubmit} className="space-y-4 my-4">
            {error && (
              <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/30 text-destructive text-sm font-medium">
                {error}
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
                  className="rounded-lg"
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
                  className="rounded-lg"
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
                  className="rounded-lg"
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
                  className="rounded-lg"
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
                className="rounded-lg"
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
                className="rounded-lg"
              />
            </div>

            <AlertDialogFooter className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-2 border-t mt-4">
              <a
                href="https://wa.me/251904944444?text=Hello%20TradeEthiopia%2C%20I%20have%20an%20inquiry."
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-emerald-700 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 rounded-xl transition"
              >
                <MessageCircle className="w-3.5 h-3.5" /> WhatsApp (+251 904 944 444)
              </a>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <Button type="button" variant="outline" onClick={handleReset} disabled={loading} className="w-full sm:w-auto">
                  Cancel
                </Button>
                <Button type="submit" disabled={loading} className="w-full sm:w-auto bg-primary hover:bg-primary/90 text-primary-foreground font-semibold px-6">
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Submitting...
                    </>
                  ) : (
                    "Submit Lead Request"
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
