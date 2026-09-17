"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FileCheck2,
  Globe2,
  Store,
  Building2,
  CheckCircle2,
  Loader2,
  HelpCircle,
  ShieldCheck,
  Send,
  Package,
  MapPin,
  DollarSign,
  Tag,
  User,
  Phone,
  Mail,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";

type Track = "international_b2b" | "local_ecommerce";

export function CreateRfqForm() {
  const router = useRouter();
  const { data: session } = authClient.useSession();

  const [track, setTrack] = useState<Track>("international_b2b");
  const [title, setTitle] = useState("");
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
    if (session?.user) {
      setContactName((prev) => prev || session.user.name || "");
      setContactEmail((prev) => prev || session.user.email || "");
    }
  }, [session?.user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !quantity.trim() || !contactName.trim() || !contactPhone.trim()) {
      toast({
        title: "Missing Information",
        description: "Please complete all required fields (Title, Quantity, Contact Name, Phone).",
        variant: "destructive",
      });
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch("/api/demands", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          track,
          title: title.trim(),
          description: description.trim() || undefined,
          quantity: quantity.trim(),
          budget: budget.trim() || undefined,
          destination: destination.trim() || undefined,
          category: category.trim() || undefined,
          contactName: contactName.trim(),
          contactPhone: contactPhone.trim(),
          contactEmail: contactEmail.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to submit request.");
      }

      setSubmitted(true);
      toast({
        title: "RFQ Submitted Successfully!",
        description: "Your sourcing request is live. Verified suppliers will respond shortly.",
      });
    } catch (err: any) {
      toast({
        title: "Submission Error",
        description: err.message || "Failed to submit RFQ. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="rounded-3xl border border-emerald-200/80 dark:border-emerald-800/60 bg-white dark:bg-slate-900 p-8 sm:p-12 text-center space-y-6 shadow-sm">
        <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-700 flex items-center justify-center text-emerald-600 dark:text-emerald-400 mx-auto">
          <CheckCircle2 className="w-8 h-8" />
        </div>

        <div className="space-y-2 max-w-md mx-auto">
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Request for Quotation Submitted
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            Your sourcing requirements have been published to verified suppliers. You will receive notifications when matching offers arrive.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/marketplace/b2b/products"
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors shadow-sm"
          >
            Return to B2B Marketplace
          </Link>
          <Button
            variant="outline"
            onClick={() => {
              setSubmitted(false);
              setTitle("");
              setDescription("");
              setQuantity("");
              setBudget("");
              setDestination("");
              setCategory("");
            }}
            className="text-xs font-semibold rounded-xl"
          >
            Post Another Request
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {/* Header card */}
      <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-gradient-to-br from-white via-slate-50/80 to-emerald-50/40 dark:from-slate-900 dark:via-slate-900/90 dark:to-emerald-950/20 p-8 sm:p-10 shadow-sm space-y-4">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-100/80 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 text-xs font-semibold border border-emerald-300/60 dark:border-emerald-700/50">
          <FileCheck2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          Direct Factory & Exporter Matching
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          Post a Request for Quotation (RFQ)
        </h1>

        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
          Tell verified suppliers what you need. Receive custom wholesale price quotations, MOQ terms, and delivery schedules directly from manufacturers.
        </p>

        {/* Track selector */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <button
            type="button"
            onClick={() => setTrack("international_b2b")}
            className={`flex items-start gap-3 p-4 rounded-2xl border text-left transition-all ${
              track === "international_b2b"
                ? "border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/40 ring-2 ring-emerald-500/20"
                : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700"
            }`}
          >
            <Globe2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                Export / Cross-Border Trade (B2B)
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Container loads, agricultural commodities, industrial machinery, and AfCFTA supplies.
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setTrack("local_ecommerce")}
            className={`flex items-start gap-3 p-4 rounded-2xl border text-left transition-all ${
              track === "local_ecommerce"
                ? "border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/40 ring-2 ring-emerald-500/20"
                : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700"
            }`}
          >
            <Store className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                Local Ethiopian Wholesale (B2C/B2B)
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Domestic commercial supplies, retail bulk stock, and local regional distribution.
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* Sourcing Details Section */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-5 shadow-sm">
        <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Package className="w-4 h-4 text-emerald-600" />
          Product & Sourcing Requirements
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5 sm:col-span-2">
            <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Product or Commodity Required <span className="text-red-500">*</span>
            </Label>
            <Input
              required
              placeholder="e.g. Specialty Grade 1 Yirgacheffe Washed Green Coffee / 500 Tons Urea Fertilizer"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="text-xs rounded-xl h-11"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Required Quantity & Unit <span className="text-red-500">*</span>
            </Label>
            <Input
              required
              placeholder="e.g. 2 x 20ft Containers / 5,000 Units"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="text-xs rounded-xl h-11"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Category
            </Label>
            <Input
              placeholder="e.g. Agriculture, Textiles, Machinery, Chemicals"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="text-xs rounded-xl h-11"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Target Budget / Unit Price (Optional)
            </Label>
            <Input
              placeholder="e.g. $4.50 / kg FOB Djibouti or ETB 500,000 total"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              className="text-xs rounded-xl h-11"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Destination Port / Delivery Location
            </Label>
            <Input
              placeholder="e.g. Djibouti Port / Modjo Dry Port / Bole, Addis Ababa"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              className="text-xs rounded-xl h-11"
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Detailed Specifications & Quality Grade (Optional)
            </Label>
            <textarea
              rows={4}
              placeholder="Describe quality requirements, moisture content, packaging specs (e.g. 60kg jute bags with GrainPro), certifications needed..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-transparent text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>
      </div>

      {/* Contact Details Section */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-5 shadow-sm">
        <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <User className="w-4 h-4 text-emerald-600" />
          Buyer / Company Contact Information
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Contact / Company Name <span className="text-red-500">*</span>
            </Label>
            <Input
              required
              placeholder="e.g. Al-Noor Trading LLC / Abebe Kebede"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              className="text-xs rounded-xl h-11"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Phone / WhatsApp Number <span className="text-red-500">*</span>
            </Label>
            <Input
              required
              placeholder="e.g. 0904944444 or +251 911 000000"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              className="text-xs rounded-xl h-11"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Email Address (Optional)
            </Label>
            <Input
              type="email"
              placeholder="e.g. sourcing@company.com"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              className="text-xs rounded-xl h-11"
            />
          </div>
        </div>
      </div>

      {/* Submit Button */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          By submitting, you agree to the{" "}
          <Link href="/terms" className="text-emerald-600 dark:text-emerald-400 underline">
            Terms of Service
          </Link>{" "}
          and{" "}
          <Link href="/commercial-policy" className="text-emerald-600 dark:text-emerald-400 underline">
            Commercial Policy
          </Link>.
        </p>

        <Button
          type="submit"
          disabled={submitting}
          className="w-full sm:w-auto px-8 h-12 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-md active:scale-95"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Submitting RFQ...
            </>
          ) : (
            <>
              <Send className="w-4 h-4 mr-2" />
              Publish Sourcing Request
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
