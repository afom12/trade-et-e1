"use client";

import {
  Users,
  Clock,
  Globe2,
  Lock,
  Phone,
  Mail,
  MapPin,
} from "lucide-react";
import { PartnersRow } from "@/features/home/components/partners-row";

export function ConsultancyTrustAndEcosystem() {
  return (
    <section className="bg-white dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800">
      {/* ── Dark Navy Trust & Direct Contact Strip (Matching poster) ── */}
      <div className="bg-[#0c244b] text-white py-6 px-4 sm:px-6 lg:px-10">
        <div className="mx-auto max-w-[1440px] grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          {/* 4 Trust Metrics */}
          <div className="md:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-4 text-center sm:text-left">
            <div className="flex items-center gap-2.5">
              <Users className="w-6 h-6 text-[#d4a520] shrink-0" />
              <div>
                <span className="block text-sm sm:text-base font-black">500+</span>
                <span className="text-[11px] text-slate-300">Businesses Supported</span>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <Clock className="w-6 h-6 text-[#d4a520] shrink-0" />
              <div>
                <span className="block text-sm sm:text-base font-black">10+ Years</span>
                <span className="text-[11px] text-slate-300">of Experience</span>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <Globe2 className="w-6 h-6 text-[#d4a520] shrink-0" />
              <div>
                <span className="block text-sm sm:text-base font-black">Real-World</span>
                <span className="text-[11px] text-slate-300">African & Global</span>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <Lock className="w-6 h-6 text-[#d4a520] shrink-0" />
              <div>
                <span className="block text-sm sm:text-base font-black">Confidentiality</span>
                <span className="text-[11px] text-slate-300">& Professional Service</span>
              </div>
            </div>
          </div>

          {/* Contact Details on Right */}
          <div className="md:col-span-4 border-t md:border-t-0 md:border-l border-white/15 pt-4 md:pt-0 md:pl-6 space-y-1 text-xs text-slate-200">
            <p className="flex items-center gap-2 font-bold text-[#f59e0b]">
              <Phone className="w-3.5 h-3.5" />
              <span>+251 929 243 367 | +251 904 944 444</span>
            </p>
            <p className="flex items-center gap-2">
              <Phone className="w-3.5 h-3.5 text-slate-400" />
              <span>+251 967 732 783</span>
            </p>
            <p className="flex items-center gap-2">
              <Mail className="w-3.5 h-3.5 text-slate-400" />
              <span>consultancy@tradethiopia.com</span>
            </p>
            <p className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-slate-400" />
              <span>Addis Ababa, Ethiopia</span>
            </p>
          </div>
        </div>
      </div>

      {/* ── Real Sliding Partner Logos (From Home Page) ── */}
      <PartnersRow />
    </section>
  );
}
