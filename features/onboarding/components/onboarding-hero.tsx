"use client";

import { TrendingUp, Package, ShieldCheck, BadgeCheck } from "lucide-react";

/** "Why Join Our Platform?" benefits row above the onboarding form (tablet and up). */
export function OnboardingHero() {
  return (
    <div className="hidden w-full sm:block">
      <div className="text-center">
        <h2 className="text-xl font-bold text-[#111827] dark:text-white sm:text-2xl">
          Why Join Our Platform?
        </h2>
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <BenefitCard
            icon={<TrendingUp className="h-5 w-5 text-[#16a34a]" />}
            iconBg="bg-[#dcfce7] dark:bg-green-500/15"
            title="Increase Sales"
            description="Access to thousands of verified buyers worldwide"
          />
          <BenefitCard
            icon={<Package className="h-5 w-5 text-[#2563eb]" />}
            iconBg="bg-[#dbeafe] dark:bg-blue-500/15"
            title="List Products"
            description="Showcase your products with detailed listings"
          />
          <BenefitCard
            icon={<ShieldCheck className="h-5 w-5 text-[#ea580c]" />}
            iconBg="bg-[#ffedd5] dark:bg-orange-500/15"
            title="Secure Payments"
            description="Safe and secure payment processing"
          />
          <BenefitCard
            icon={<BadgeCheck className="h-5 w-5 text-[#7c3aed]" />}
            iconBg="bg-[#ede9fe] dark:bg-violet-500/15"
            title="Verified Badge"
            description="Earn trust with verification badge"
          />
        </div>
      </div>
    </div>
  );
}

function BenefitCard({
  icon,
  iconBg,
  title,
  description,
}: {
  icon: React.ReactNode;
  iconBg: string;
  title: string;
  description: string;
}) {
  return (
    <div className="group rounded-2xl border border-[#e5e7eb] bg-white p-5 text-center shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg dark:border-white/10 dark:bg-[#10141f]/80">
      <div
        className={`mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full ${iconBg} transition-transform duration-300 group-hover:scale-110`}
      >
        {icon}
      </div>
      <h3 className="text-sm font-bold text-[#111827] dark:text-white">
        {title}
      </h3>
      <p className="mt-1 text-xs text-[#6b7280] dark:text-slate-400">
        {description}
      </p>
    </div>
  );
}
