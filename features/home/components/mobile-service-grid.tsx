import Link from "next/link";
import {
  Globe,
  Handshake,
  Ship,
  MoreHorizontal,
  Package,
} from "lucide-react";
import {
  TesbinnIcon,
  BunaTaleIcon,
  TradexTvIcon,
  EnisraIcon,
} from "@/components/icons/custom-brand-icons";

const services = [
  { icon: Package, label: "Local\nProducts", href: "/marketplace/local/products", color: "#16a34a" },
  { icon: Globe, label: "Africa\nMarketplace", href: "/marketplace/africa/products", color: "#2563eb" },
  { icon: Globe, label: "Global\nMarketplace", href: "/global/products", color: "#ea580c" },
  { icon: Handshake, label: "B2B\nTrade", href: "/marketplace/b2b/products", color: "#7c3aed" },
  { icon: TesbinnIcon, label: "TESBINN\nTraining", href: "https://tesbinn.com", isBrand: true },
  { icon: TradexTvIcon, label: "TradeEx TV\nMedia", href: "https://www.tradextv.com", isBrand: true },
  { icon: EnisraIcon, label: "Enisra\nJobs", href: "https://enisra.com", isBrand: true },
  { icon: Ship, label: "Import/Export\nDeals", href: "/marketplace/b2b/products", color: "#2563eb" },
  { icon: BunaTaleIcon, label: "BunaTale\nCoffee", href: "https://www.bunatalecoffee.com", isBrand: true },
  { icon: MoreHorizontal, label: "More\nServices", href: "/services", color: "#6b7280" },
];

export function MobileServiceGrid() {
  return (
    <section className="bg-white border-b border-gray-150 px-3 py-5 lg:hidden">
      <div className="grid grid-cols-5 gap-y-5 gap-x-1">
        {services.map((service) => (
          <Link
            key={service.label}
            href={service.href}
            target={service.href.startsWith("http") ? "_blank" : undefined}
            rel={service.href.startsWith("http") ? "noopener noreferrer" : undefined}
            className="group flex min-w-0 flex-col items-center gap-1.5 rounded-lg py-1 transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
          >
            {/* Circular container with subtle border and shadow */}
            <div className="flex h-11 w-11 items-center justify-center rounded-full border border-gray-100 bg-white shadow-xs transition-transform duration-300 group-hover:scale-105 p-1.5 overflow-hidden">
              <service.icon
                className={service.isBrand ? "h-6 w-6 shrink-0" : "h-5 w-5"}
                style={!service.isBrand && service.color ? { color: service.color } : undefined}
              />
            </div>
            {/* Centered multi-line label */}
            <p className="max-w-full whitespace-pre-line break-words text-center text-[9px] font-semibold leading-tight text-gray-700">
              {service.label}
            </p>
          </Link>
        ))}
      </div>
    </section>
  );
}
