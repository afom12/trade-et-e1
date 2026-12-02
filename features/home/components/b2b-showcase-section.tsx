import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, Globe, PhoneCall, Send, ShieldCheck, Sparkles } from "lucide-react";
import { isAppwriteImage } from "@/lib/image-delivery";
import { HomeSectionHeader } from "./home-section-header";

interface RawB2BProduct {
  id: number | string;
  productName: string;
  quality?: string | null;
  price?: string | null;
  quantity?: string | null;
  image?: string | null;
  email?: string | null;
  contact?: string | null;
  postedBy?: string | null;
  sellerCompany?: string | null;
  status?: string | null;
  isFeatured?: boolean;
}

function getCategoryName(name: string): string {
  const n = name.toLowerCase();
  if (n.includes("coffee") || n.includes("yigracheffe") || n.includes("sidama")) return "Coffee & Beverages";
  if (n.includes("avocado")) return "Fresh Produce";
  if (n.includes("lupini") || n.includes("kidney") || n.includes("chickpea") || n.includes("bean") || n.includes("flour")) return "Pulses & Legumes";
  if (n.includes("pepper") || n.includes("chile") || n.includes("cardamon") || n.includes("spice")) return "Spices & Seasonings";
  if (n.includes("frankincense") || n.includes("resin") || n.includes("gum")) return "Natural Resins";
  return "Agriculture & Commodities";
}

function getSupplierName(prod: RawB2BProduct): string {
  if (prod.postedBy) return prod.postedBy;
  if (prod.sellerCompany) return prod.sellerCompany;
  const email = prod.email;
  if (!email) return "Verified Ethiopian Exporter";
  if (email.includes("sajoet")) return "Sajoet Trading LLC";
  if (email.includes("eferata")) return "Eferata Import & Export PLC";
  if (email.includes("kaliabu")) return "Kali Coffee Exporters";
  if (email.includes("muhaba")) return "Muhaba Coffee Trade";
  if (email.includes("abinetyemariam")) return "Abinet Spice Exporters";
  return email.split("@")[0] || "TradeEthiopia Verified Exporter";
}

function deduplicateProducts(items: RawB2BProduct[]): RawB2BProduct[] {
  const seenNames = new Set<string>();
  const uniqueList: RawB2BProduct[] = [];

  for (const item of items) {
    const normName = item.productName?.trim().toLowerCase();
    if (normName && !seenNames.has(normName)) {
      seenNames.add(normName);
      uniqueList.push(item);
    }
  }

  return uniqueList;
}

function formatB2BDeal(prod: RawB2BProduct) {
  const cleanName = prod.productName?.trim() || "Export Commodity";
  const qualityTag = prod.quality?.trim() || "Export Grade";
  const priceDisplay = prod.price?.trim() && prod.price?.trim() !== "0" ? prod.price.trim() : "Inquire Bulk Price";

  let rawMoq = prod.quantity?.trim() || "1 Container";
  if (rawMoq.toLowerCase().startsWith("moq:")) {
    rawMoq = rawMoq.substring(4).trim();
  }
  const moqDisplay = `MOQ: ${rawMoq}`;

  return {
    id: String(prod.id),
    title: cleanName,
    subtitle: qualityTag,
    category: getCategoryName(cleanName),
    price: priceDisplay,
    moq: moqDisplay,
    moqValue: rawMoq,
    badge: qualityTag,
    contact: prod.contact || "+251904944444",
    image: prod.image || "https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/0fynuljwkaa9/view?project=66fa8216001614a2f7cd",
    supplier: getSupplierName(prod),
  };
}

const TRUST_INDICATORS = [
  { icon: ShieldCheck, label: "Verified Exporters Only" },
  { icon: Sparkles, label: "AI Smart Supplier Matching" },
  { icon: Globe, label: "Cross-Border B2B Trade" },
];

export function B2BShowcaseSection({
  initialProducts = [],
}: {
  initialProducts?: RawB2BProduct[];
}) {
  const b2bDeals = deduplicateProducts(
    initialProducts.filter(
      (product) =>
        (!product.status || product.status.toLowerCase() === "approved") &&
        Boolean(product.isFeatured),
    ),
  )
    .slice(0, 10)
    .map(formatB2BDeal);

  return (
    <section aria-labelledby="b2b-showcase-heading" className="w-full min-w-0 space-y-5 sm:space-y-4">
      <div>
        <HomeSectionHeader
          eyebrow={
            <>
              <Globe className="h-3 w-3" aria-hidden="true" />
              Global B2B wholesale trade
            </>
          }
          title="Featured B2B Wholesale Deals"
          titleId="b2b-showcase-heading"
          phoneDescription="Bulk offers from verified exporters."
          action={{ href: "/marketplace/b2b/products", label: "See all" }}
          actionStyle="arrow-on-phones"
          className="max-sm:items-center"
        />
      </div>

      {/*
        Horizontal product rail — bleeds to the screen edge on mobile/tablet, aligned to the gutter.
        Phones: each card is (viewport - 28px) / 1.85 wide, so one full card and most of the next
        are visible (about 196px on a 390px phone, 179px on 360px, 158px on 320px).
      */}
      <div
        className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto scroll-smooth px-4 pb-2 pt-1 no-scrollbar sm:-mx-6 sm:py-1 sm:pb-1.5 sm:scroll-px-6 sm:gap-3 sm:px-6 lg:mx-0 lg:scroll-px-0 lg:px-0"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {b2bDeals.map((prod) => (
          <Link
            key={prod.id}
            href={`/marketplace/b2b/product/${prod.id}`}
            className="group relative flex w-[calc((100vw-28px)/1.85)] shrink-0 snap-start flex-col justify-between overflow-hidden rounded-[20px] border border-[#edf0ee] bg-white shadow-[0_6px_18px_-10px_rgba(17,24,28,0.14)] sm:shadow-[0_2px_10px_rgba(0,0,0,0.03)] transition-all duration-200 hover:border-[#144f33]/30 hover:shadow-md sm:w-[190px] sm:rounded-[22px] md:w-[205px]"
          >
            <div>
              {/*
                Image with floating quality badge and supplier phone. Desktop/tablet: badge
                bottom-left, phone top-right. Phones: badge as a green chip top-left, phone
                as a dark glass pill bottom-left.
              */}
              <div className="relative aspect-[11/10] w-full overflow-hidden bg-[#f3f4f3] max-sm:aspect-[3/2]">
                <Image
                  src={prod.image}
                  alt={prod.title}
                  fill
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                  sizes="(max-width: 640px) 55vw, 210px"
                  unoptimized={isAppwriteImage(prod.image)}
                />
                {prod.badge && (
                  <span className="absolute bottom-2 left-2 z-10 max-w-[calc(100%-1rem)] truncate rounded-[6px] bg-[#121815]/80 px-1.5 py-0.5 text-[10px] font-bold tracking-tight text-white shadow-xs backdrop-blur-md sm:bottom-2.5 sm:left-2.5 sm:rounded-[6px] sm:px-2 sm:text-[10.5px] max-sm:bottom-auto max-sm:left-2.5 max-sm:top-2.5 max-sm:rounded-full max-sm:bg-[#124b30]/90 max-sm:px-2 max-sm:py-1 max-sm:text-[10px] max-sm:uppercase max-sm:leading-none max-sm:tracking-[0.08em]">
                    {prod.badge}
                  </span>
                )}
                {prod.contact && (
                  <span
                    className="absolute right-2 top-2 z-10 flex max-w-[calc(100%-1rem)] items-center gap-1 rounded-full bg-white/90 px-2 py-1 text-[10px] font-bold leading-none text-[#124b30] shadow-[0_2px_6px_rgba(0,0,0,0.08)] backdrop-blur-md sm:right-2.5 sm:top-2.5 sm:text-[9.5px] max-sm:bottom-2.5 max-sm:left-2.5 max-sm:right-auto max-sm:top-auto max-sm:bg-black/55 max-sm:font-semibold max-sm:text-white"
                    title={`Supplier phone: ${prod.contact}`}
                    aria-label={`Supplier phone: ${prod.contact}`}
                  >
                    <PhoneCall className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span className="truncate">{prod.contact}</span>
                  </span>
                )}
              </div>

              {/* Card information */}
              <div className="px-3 pt-2.5 max-sm:px-3.5 max-sm:pt-3.5">
                <span className="block truncate text-[10px] font-semibold uppercase leading-none tracking-wider text-[#1b7a4e] sm:text-[9px] max-sm:text-[#5a6e60]">
                  {prod.category}
                </span>
                <h3 className="mt-1.5 line-clamp-2 text-[13px] font-semibold leading-snug text-[#141d18] transition-colors group-hover:text-[#144f33] sm:mt-1 max-sm:mt-2 max-sm:min-h-[2.75em] max-sm:text-[14px] max-sm:font-medium">
                  {prod.title}
                </h3>
                <div className="mt-1 flex items-center gap-1 text-[10.5px] font-normal leading-none text-[#6b7570] sm:text-[11px] max-sm:mt-1.5 max-sm:text-[11px]">
                  <span className="truncate">{prod.supplier}</span>
                  <span
                    className="ml-0.5 inline-flex h-[13px] w-[13px] shrink-0 items-center justify-center rounded-full bg-[#1b7a4e] text-white"
                    title="Verified Supplier"
                  >
                    <Check className="h-2 w-2 stroke-[3.5]" />
                  </span>
                </div>
              </div>
            </div>


            {/*
              Phones: divider, price with an MOQ pill, and a full-width "Request a quote"
              button. It is a visual affordance on the card link (no nested link).
            */}
            <div className="px-3.5 pb-3.5 sm:hidden">
              <div className="mt-3 flex flex-col items-start gap-1.5 border-t border-[#f0f2f1] pt-3">
                <span className="min-w-0 break-words text-[15px] font-bold leading-tight tracking-tight text-[#11181c]">
                  {prod.price}
                </span>
                <span className="max-w-full truncate rounded-full bg-[#eef7f2] px-2 py-1 text-[10px] font-semibold leading-none text-[#1b7a4e]">
                  MOQ {prod.moqValue}
                </span>
              </div>
              <span className="mt-3 flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-[#dfe5e2] bg-white text-[12px] font-semibold text-[#142018] transition group-hover:border-[#124b30] group-hover:bg-[#124b30] group-hover:text-white">
                Request a quote
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </div>

            {/* Tablet and desktop bottom row: price, MOQ & quote action */}
            <div className="flex items-end justify-between gap-1.5 px-3 pb-3 pt-2 max-sm:hidden">
              <div className="flex min-w-0 flex-col">
                <span className="line-clamp-2 break-words text-[14.5px] font-bold leading-tight tracking-tight text-[#11181c] sm:text-[14px]">
                  {prod.price}
                </span>
                <span className="mt-1 block truncate text-[10.5px] font-normal leading-none text-[#8e9893] sm:mt-0.5 sm:text-[10px]">
                  {prod.moq}
                </span>
              </div>

              <span
                className="flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-[10px] bg-[#124b30] text-white shadow-xs transition-all group-hover:bg-[#18603e]"
                title="Get Quote"
              >
                <Send className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                <span className="sr-only">Get Quote</span>
              </span>
            </div>
          </Link>
        ))}
      </div>

      {/* Trust indicators */}
      {/* Phones: plain icon + label items in one swipeable row. Tablet and up: wrapped pills as before. */}
      <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 no-scrollbar sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 max-sm:gap-5 max-sm:border-t max-sm:border-[#e6ebe8] max-sm:pt-4">
        {TRUST_INDICATORS.map(({ icon: Icon, label }) => (
          <li
            key={label}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#edf0ee] bg-white px-3 py-2 text-[11.5px] font-semibold text-[#3d4a42] shadow-[0_1px_4px_rgba(0,0,0,0.03)] sm:py-1.5 sm:text-[11px] max-sm:border-0 max-sm:bg-transparent max-sm:px-0 max-sm:py-0.5 max-sm:font-medium max-sm:text-[#5f6b65] max-sm:shadow-none"
          >
            <Icon className="h-3.5 w-3.5 shrink-0 text-[#1b7a4e] sm:h-3 sm:w-3" aria-hidden="true" />
            {label}
          </li>
        ))}
      </ul>
    </section>
  );
}
