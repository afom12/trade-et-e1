"use client";

import React, { useState, use } from "react";
import Link from "next/link";
import { notFound, usePathname, useRouter } from "next/navigation";
import {
  ShieldCheck,
  MapPin,
  Package,
  ArrowLeft,
  Send,
  Mail,
  PhoneCall,
  X,
  CheckCircle2,
  Building2,
  Globe,
  ArrowRight,
  ChevronRight,
} from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { authClient } from "@/lib/auth-client";
import { OLD_TRADETHIOPIA_LISTINGS } from "@/features/marketplaces/data/tradethiopia-listings";
import { MarketplaceFooter } from "@/features/marketplaces/components/marketplace-footer";

export default function B2BListingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const listingId = Number(resolvedParams.id);
  const item = OLD_TRADETHIOPIA_LISTINGS.find((listing) => listing.id === listingId);

  const router = useRouter();
  const pathname = usePathname();
  const { data: session } = authClient.useSession();

  const [rfqModalOpen, setRfqModalOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  if (!item) {
    notFound();
  }

  const requireAuth = () => {
    if (!session?.user) {
      router.push(`/sign-in?callbackUrl=${encodeURIComponent(pathname || "/marketplace/b2b")}`);
      return false;
    }
    return true;
  };

  const openRfqModal = () => {
    if (!requireAuth()) return;
    setRfqModalOpen(true);
  };

  const handleRfqSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setTimeout(() => {
      setRfqModalOpen(false);
      setSubmitted(false);
    }, 2000);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20 pt-[64px] md:pt-[104px]">

      {/* Top Header Navigation */}
      <div className="bg-white border-b border-slate-200 py-3 shadow-2xs">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "B2B Marketplace", href: "/marketplace/b2b" },
              { label: "Products Catalog", href: "/marketplace/b2b/products" },
              { label: item.productName },
            ]}
          />
        </div>
      </div>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6">

        {/* Back Link */}
        <Link
          href="/marketplace/b2b"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-emerald-600 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Back to B2B Marketplace
        </Link>

        {/* Top Listing Detail Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

          {/* Left: Listing Image */}
          <div className="lg:col-span-6 space-y-4">
            <div className="relative w-full aspect-4/3 rounded-3xl bg-white border border-slate-200/80 shadow-md overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.image}
                alt={item.productName}
                className="h-full w-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = "/images/spices-bundle.png";
                }}
              />
              <span className="absolute top-4 left-4 px-3 py-1 rounded-lg text-xs font-extrabold bg-emerald-700 text-white flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5" /> Approved Supplier Offer
              </span>
            </div>
          </div>

          {/* Right: Listing Info & Contact Action */}
          <div className="lg:col-span-6 space-y-5">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-600 uppercase tracking-wide">
                <span>{item.category}</span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <MapPin className="h-3 w-3" /> {item.location || "Ethiopia"}
                </span>
              </div>

              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">
                {item.productName}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                {item.quality}
              </p>
            </div>

            {/* Quantity & Status Cards */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-white border border-slate-200/80">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Available Quantity</span>
                <span className="font-extrabold text-slate-900 flex items-center gap-1.5 mt-0.5">
                  <Package className="h-3.5 w-3.5 text-emerald-600" /> {item.quantity}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-white border border-slate-200/80">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Listing Status</span>
                <span className="font-extrabold text-emerald-700 flex items-center gap-1.5 mt-0.5">
                  <CheckCircle2 className="h-3.5 w-3.5" /> {item.status}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-white border border-slate-200/80">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Quality / Grade</span>
                <span className="font-extrabold text-slate-900">{item.quality}</span>
              </div>

              <div className="p-3 rounded-xl bg-white border border-slate-200/80">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Origin</span>
                <span className="font-extrabold text-slate-900 flex items-center gap-1.5">
                  <Globe className="h-3.5 w-3.5 text-emerald-600" /> {item.location || "Ethiopia"}
                </span>
              </div>
            </div>

            {/* Direct Supplier Contact Card */}
            <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200/80 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-sm text-slate-900 flex items-center gap-1.5">
                  <Building2 className="h-4 w-4 text-emerald-700" /> Direct Supplier Contact
                </span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white font-bold text-[10px]">
                  Verified Listing
                </span>
              </div>

              <div className="space-y-1.5 text-xs text-slate-700">
                <a href={`mailto:${item.email}`} className="flex items-center gap-1.5 font-medium hover:text-emerald-700 transition-colors">
                  <Mail className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                  <span className="truncate">{item.email}</span>
                </a>
                <a href={`tel:${item.contact.replace(/\s/g, "")}`} className="flex items-center gap-1.5 font-bold hover:text-emerald-700 transition-colors">
                  <PhoneCall className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                  <span>{item.contact}</span>
                </a>
              </div>
            </div>

            {/* Primary Action Button */}
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={openRfqModal}
                className="flex-1 flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-lg shadow-emerald-600/30 transition-all"
              >
                <Send className="h-4 w-4" /> Request Proforma Invoice
              </button>
            </div>
          </div>
        </div>

        {/* Offer Details Section */}
        <section className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
          <h2 className="text-base font-extrabold text-slate-900">
            Offer Details
          </h2>

          <p className="text-xs text-slate-600 leading-relaxed">
            This offer was submitted and approved directly on the TradeEthiopia.com verified export commodity network. Contact the supplier directly using the details above, or submit a proforma invoice request to start the sourcing process through TradeEthiopia&apos;s trade assurance system.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div className="flex justify-between p-2.5 rounded-xl bg-slate-50 text-xs">
              <span className="text-slate-500 font-medium">Product</span>
              <span className="font-bold text-slate-900">{item.productName}</span>
            </div>
            <div className="flex justify-between p-2.5 rounded-xl bg-slate-50 text-xs">
              <span className="text-slate-500 font-medium">Quality / Grade</span>
              <span className="font-bold text-slate-900">{item.quality}</span>
            </div>
            <div className="flex justify-between p-2.5 rounded-xl bg-slate-50 text-xs">
              <span className="text-slate-500 font-medium">Available Quantity</span>
              <span className="font-bold text-slate-900">{item.quantity}</span>
            </div>
            <div className="flex justify-between p-2.5 rounded-xl bg-slate-50 text-xs">
              <span className="text-slate-500 font-medium">Origin</span>
              <span className="font-bold text-slate-900">{item.location || "Ethiopia"}</span>
            </div>
            <div className="flex justify-between p-2.5 rounded-xl bg-slate-50 text-xs">
              <span className="text-slate-500 font-medium">Category</span>
              <span className="font-bold text-slate-900">{item.category}</span>
            </div>
            <div className="flex justify-between p-2.5 rounded-xl bg-slate-50 text-xs">
              <span className="text-slate-500 font-medium">Listing ID</span>
              <span className="font-bold text-slate-900">#{item.id}</span>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════
            RELATED VERIFIED EXPORT COMMODITIES & OFFERS
            ═══════════════════════════════════════════════════════════ */}
        <section className="space-y-4 pt-6 border-t border-slate-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
                RECOMMENDED COMMODITY OFFERS
              </span>
              <h3 className="text-lg font-extrabold text-slate-900 mt-1">
                Related Ethiopian Export Commodities & Bulk Offers
              </h3>
              <p className="text-xs text-slate-500">
                Explore similar verified export listings from TradeEthiopia certified suppliers
              </p>
            </div>
            
            <Link
              href="/marketplace/b2b#tradethiopia-verified-catalog"
              className="text-xs font-bold text-emerald-700 hover:underline flex items-center gap-1 shrink-0"
            >
              <span>View All Export Offers</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Related Listings Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {OLD_TRADETHIOPIA_LISTINGS
              .filter((listing) => listing.id !== item.id)
              .slice(0, 4)
              .map((relItem) => (
                <div
                  key={relItem.id}
                  className="group relative flex flex-col justify-between rounded-3xl bg-white p-4 border border-slate-200/90 shadow-2xs hover:shadow-xl hover:border-emerald-500/50 transition-all duration-300 space-y-3"
                >
                  <div className="space-y-3">
                    <div className="relative w-full h-40 rounded-2xl overflow-hidden bg-slate-50 border border-slate-100">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={relItem.image}
                        alt={relItem.productName}
                        className="h-full w-full object-cover group-hover:scale-105 transition duration-500"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = "/images/spices-bundle.png";
                        }}
                      />
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md text-[9.5px] font-extrabold bg-emerald-700 text-white flex items-center gap-1">
                        <ShieldCheck className="h-3 w-3" /> Approved
                      </span>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[10px] font-bold text-slate-400">
                        <span>{relItem.quality || "Export Grade"}</span>
                        <span>📍 {relItem.location || "Ethiopia"}</span>
                      </div>
                      <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 line-clamp-1 group-hover:text-emerald-700 transition-colors">
                        {relItem.productName}
                      </h4>
                      <div className="text-[10px] text-slate-500 font-medium">
                        Available: <span className="font-bold text-slate-900">{relItem.quantity}</span>
                      </div>
                    </div>
                  </div>

                  <Link
                    href={`/marketplace/b2b/listing/${relItem.id}`}
                    className="w-full py-2 rounded-xl bg-[#0c244b] hover:bg-emerald-600 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-xs"
                  >
                    <span>View Detail</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ))}
          </div>
        </section>

      </main>

      {/* WORLD-CLASS MARKETPLACE FOOTER */}
      <MarketplaceFooter />

      {/* RFQ Modal */}
      {rfqModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="relative w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4">
            <button
              type="button"
              onClick={() => setRfqModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="h-5 w-5" />
            </button>

            {submitted ? (
              <div className="py-8 text-center space-y-3">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">
                  Proforma Invoice Request Sent!
                </h3>
                <p className="text-xs text-slate-500">
                  The supplier for {item.productName} has received your inquiry and will respond via email or phone.
                </p>
              </div>
            ) : (
              <form onSubmit={handleRfqSubmit} className="space-y-4">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wide text-emerald-600">
                    Direct Supplier RFQ
                  </span>
                  <h3 className="text-base font-bold text-slate-900 line-clamp-1">
                    {item.productName} ({item.quality})
                  </h3>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Required Quantity
                    </label>
                    <input
                      type="text"
                      name="quantity"
                      defaultValue={item.quantity}
                      required
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Destination Port / Notes
                    </label>
                    <textarea
                      name="notes"
                      rows={3}
                      placeholder="Specify port of destination, packaging, timeline..."
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md transition-all"
                >
                  <Send className="h-4 w-4" /> Send Request
                </button>
              </form>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
