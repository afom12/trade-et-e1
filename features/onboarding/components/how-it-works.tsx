"use client";

import { UserPlus, ShieldCheck, PackagePlus, Rocket } from "lucide-react";

const stepsData = [
  {
    number: 1,
    title: "Register",
    description: "Fill out the registration form with your details",
    icon: <UserPlus className="h-5 w-5" />,
  },
  {
    number: 2,
    title: "Get Verified",
    description: "Our team will review and verify your account",
    icon: <ShieldCheck className="h-5 w-5" />,
  },
  {
    number: 3,
    title: "List Products",
    description: "Add your products and services to the platform",
    icon: <PackagePlus className="h-5 w-5" />,
  },
  {
    number: 4,
    title: "Start Selling",
    description: "Connect with buyers and grow your business",
    icon: <Rocket className="h-5 w-5" />,
  },
];

export function HowItWorks() {
  return (
    <div className="hidden w-full rounded-3xl border border-[#e5e7eb] bg-white px-6 py-14 text-center sm:block shadow-sm dark:border-white/10 dark:bg-[#10141f]/80 sm:px-10">
      <h2 className="text-2xl font-bold text-[#111827] dark:text-white sm:text-3xl">
        How It Works
      </h2>

      <div className="relative mx-auto mt-10 grid max-w-4xl grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
        {/* Connecting line (desktop only) */}
        <div className="pointer-events-none absolute left-[12.5%] right-[12.5%] top-8 hidden h-0.5 bg-gradient-to-r from-[#22c55e]/30 via-[#22c55e] to-[#22c55e]/30 lg:block" />

        {stepsData.map((step) => (
          <div key={step.number} className="relative flex flex-col items-center">
            {/* Number circle */}
            <div className="relative z-10 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-[#16a34a] to-[#22c55e] text-xl font-extrabold text-white shadow-lg shadow-green-500/25 transition-transform duration-300 hover:scale-110">
              {step.number}
            </div>
            <h3 className="mt-4 text-base font-bold text-[#111827] dark:text-white">
              {step.title}
            </h3>
            <p className="mt-1.5 max-w-[180px] text-sm text-[#6b7280] dark:text-slate-400">
              {step.description}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
