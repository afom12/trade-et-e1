"use client";

import Link from "next/link";
import {
  Globe,
  Handshake,
  GraduationCap,
  Users,
  Ship,
  MoreHorizontal,
  Tv,
  Coffee,
  Package,
} from "lucide-react";

const services = [
  { icon: Package, label: "Local\nProducts", href: "/marketplace/local/products", color: "#16a34a" },
  { icon: Globe, label: "Africa\nMarketplace", href: "/marketplace/africa", color: "#2563eb" },
  { icon: Globe, label: "Global\nMarketplace", href: "/global", color: "#ea580c" },
  { icon: Handshake, label: "B2B\nTrade", href: "/marketplace/b2b", color: "#7c3aed" },
  { icon: GraduationCap, label: "TESBINN\nTraining", href: "https://tesbinn.com", color: "#16a34a" },
  { icon: Tv, label: "TradeEx TV\nMedia", href: "https://www.tradextv.com", color: "#ef4444" },
  { icon: Users, label: "Enisra\nJobs", href: "https://enisra.com", color: "#16a34a" },
  { icon: Ship, label: "Import/Export\nDeals", href: "/marketplace/b2b", color: "#2563eb" },
  { icon: Coffee, label: "BunaTale\nCoffee", href: "https://www.bunatalecoffee.com", color: "#854d0e" },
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
            className="flex flex-col items-center gap-1.5 transition active:scale-95 group"
          >
            {/* Circular container with subtle border and shadow */}
            <div className="flex h-11 w-11 items-center justify-center rounded-full border border-gray-100 bg-white shadow-sm transition-transform duration-300 group-hover:scale-105">
              <service.icon
                className="h-5 w-5"
                style={{ color: service.color }}
              />
            </div>
            {/* Centered multi-line label */}
            <p className="text-[9px] font-semibold text-gray-700 text-center leading-tight whitespace-pre-line">
              {service.label}
            </p>
          </Link>
        ))}
      </div>
    </section>
  );
}
