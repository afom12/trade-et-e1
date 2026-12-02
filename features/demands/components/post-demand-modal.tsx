"use client";

import { useEffect, useState } from "react";
import { Loader2, Megaphone, CheckCircle2, Globe2, Store } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
} from "@/components/ui/alert-dialog";
import { toast } from "@/hooks/use-toast";

type Track = "international_b2b" | "local_ecommerce";

interface PostDemandModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultTrack?: Track;
  defaultTitle?: string;
  onPosted?: () => void;
}

export function PostDemandModal({
  isOpen,
  onClose,
  defaultTrack = "international_b2b",
  defaultTitle = "",
  onPosted,
}: PostDemandModalProps) {
  const { data: session } = authClient.useSession();

  const [track, setTrack] = useState<Track>(defaultTrack);
  const [title, setTitle] = useState(defaultTitle);
  const [description, setDescription] = useState("");
  const [quantity, setQuantity] = useState("");
  const [budget, setBudget] = useState("");
  const [destination, setDestination] = useState("");
  const [category, setCategory] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setTrack(defaultTrack);
    setTitle(defaultTitle);
    setSubmitted(false);
    if (session?.user) {
      setContactName((prev) => prev || session.user.name || "");
      setContactEmail((prev) => prev || session.user.email || "");
    }
  }, [isOpen, defaultTrack, defaultTitle, session?.user]);

  const reset = () => {
    setTitle("");
    setDescription("");
    setQuantity("");
    setBudget("");
    setDestination("");
    setCategory("");
    setSubmitted(false);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!session?.user) {
      window.location.href = `/sign-in?callbackUrl=${encodeURIComponent(window.location.pathname)}`;
      return;
    }

    if (description.trim().length < 2) {
      toast({
        title: "Details required",
        description: "Please enter a description or specification for what you need.",
        variant: "destructive",
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/demands", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          quantity,
          budget: budget || undefined,
          destination: destination || undefined,
          category: category || undefined,
          track,
          contactName,
          contactPhone,
          contactEmail: contactEmail || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        toast({
          title: "Couldn't post your buying request",
          description: data.error || "Please check the form and try again.",
          variant: "destructive",
        });
        return;
      }

      setSubmitted(true);
      onPosted?.();
    } catch (err) {
      console.error("Failed to post demand:", err);
      toast({ title: "Couldn't post your buying request", description: "Please try again.", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <AlertDialogContent className="max-h-[92vh] max-w-lg overflow-y-auto">
        {submitted ? (
          <div className="space-y-4 py-4 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <AlertDialogHeader className="space-y-2">
              <AlertDialogTitle className="text-center">Buying request submitted</AlertDialogTitle>
              <AlertDialogDescription className="text-center">
                We review every buying request before publishing it, so suppliers only see genuine requests. You&apos;ll get an
                email the moment it goes live — your phone number stays hidden until you accept a supplier.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <Button onClick={handleClose} className="w-full">Done</Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <AlertDialogHeader className="space-y-2 text-left">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-amber-600 dark:bg-amber-950 dark:text-amber-400">
                <Megaphone className="h-5 w-5" />
              </div>
              <AlertDialogTitle>Post a buying request</AlertDialogTitle>
              <AlertDialogDescription>
                Tell the market what you need and let verified suppliers come to you. Your contact details stay private
                until you accept someone.
              </AlertDialogDescription>
            </AlertDialogHeader>

            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { value: "international_b2b" as const, label: "International B2B", icon: Globe2 },
                  { value: "local_ecommerce" as const, label: "Local B2B", icon: Store },
                ]
              ).map((option) => {
                const Icon = option.icon;
                const active = track === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setTrack(option.value)}
                    className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                      active
                        ? "border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                        : "border-input text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {option.label}
                  </button>
                );
              })}
            </div>

            <div className="space-y-1.5">
              <Label>What do you need? *</Label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Sidama Grade 4 green coffee"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label>Details *</Label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                required
                placeholder="Specifications, grade, packaging, timeline…"
                className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Quantity *</Label>
                <Input value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="e.g. 2 containers" required />
              </div>
              <div className="space-y-1.5">
                <Label>Budget</Label>
                <Input value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="e.g. $4,200/ton" />
              </div>
              <div className="space-y-1.5">
                <Label>Destination</Label>
                <Input value={destination} onChange={(e) => setDestination(e.target.value)} placeholder="e.g. Jebel Ali, UAE" />
              </div>
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="e.g. Coffee" />
              </div>
            </div>

            <div className="rounded-xl border bg-muted/40 p-3 space-y-3">
              <p className="text-[11px] font-semibold text-muted-foreground">
                Private — released only to suppliers you accept.
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Contact name *</Label>
                  <Input value={contactName} onChange={(e) => setContactName(e.target.value)} required />
                </div>
                <div className="space-y-1.5">
                  <Label>Phone *</Label>
                  <Input
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="+251911223344"
                    required
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Email</Label>
                <Input type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} />
              </div>
            </div>

            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={handleClose} className="flex-1">
                Cancel
              </Button>
              <Button type="submit" disabled={submitting} className="flex-1 gap-2">
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Post Buying Request
              </Button>
            </div>
          </form>
        )}
      </AlertDialogContent>
    </AlertDialog>
  );
}
