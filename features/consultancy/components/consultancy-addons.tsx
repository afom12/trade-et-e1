"use client";

import {
  Presentation,
  Building,
  Globe2,
  Share2,
  BookOpen,
  BarChart3,
} from "lucide-react";

const addons = [
  {
    icon: Presentation,
    title: "Investor Pitch Deck",
    detail: "Up to 15 slides",
    price: "ETB 29,000",
  },
  {
    icon: Building,
    title: "Company Profile + Logo",
    detail: "Full branding package",
    price: "ETB 18,500",
  },
  {
    icon: Globe2,
    title: "Starter Website",
    detail: "1–3 pages",
    price: "ETB 14,900",
  },
  {
    icon: Share2,
    title: "Social Media Launch Kit",
    detail: "All major platforms",
    price: "ETB 9,500",
  },
  {
    icon: BookOpen,
    title: "Staff Training Manual",
    detail: "Custom to your business",
    price: "ETB 25,000",
  },
  {
    icon: BarChart3,
    title: "Monthly Marketing Management",
    detail: "Ongoing support",
    price: "ETB 45,000/month",
  },
];

export function ConsultancyAddons() {
  return (
    <section className="py-14 sm:py-18 lg:py-20 bg-[#f8f9fb] dark:bg-slate-900">
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12">
        {/* Header */}
        <div className="text-center space-y-2 mb-10 sm:mb-12">
          <h2 className="text-xl sm:text-2xl lg:text-3xl font-black text-[#0c244b] dark:text-white tracking-tight">
            Add-On Services
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Available with any consultancy package
          </p>
        </div>

        {/* Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {addons.map((addon) => (
            <div
              key={addon.title}
              className="group flex items-center gap-4 p-5 rounded-2xl bg-white dark:bg-white/5 border border-slate-100 dark:border-white/10 transition-all duration-300 hover:shadow-lg hover:shadow-slate-100/60 dark:hover:shadow-black/20 hover:-translate-y-0.5"
            >
              {/* Icon */}
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#0c244b] to-[#1a3b6d] flex items-center justify-center shrink-0 shadow-md group-hover:shadow-lg transition-shadow">
                <addon.icon className="w-5 h-5 text-[#d4a520]" />
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-extrabold text-[#0c244b] dark:text-white leading-tight">
                  {addon.title}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {addon.detail}
                </p>
              </div>

              {/* Price */}
              <div className="shrink-0 text-right">
                <span className="text-sm font-black text-[#0c244b] dark:text-white whitespace-nowrap">
                  {addon.price}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
