import { Phone, Mail, Globe } from "lucide-react";

export function ConsultancyContactBar() {
  return (
    <section className="bg-gradient-to-r from-[#0c244b] to-[#0f2d5e] py-10 sm:py-12">
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-6 lg:gap-10">
          {/* Left: Brand */}
          <div className="text-center lg:text-left space-y-1.5">
            <h3 className="text-base sm:text-lg font-black text-white">
              TradeEthiopia Group
            </h3>
            <p className="text-xs sm:text-sm text-slate-400">
              Business Growth & International Trade Consultancy
            </p>
            <p className="text-[11px] text-[#d4a520] font-semibold italic">
              Get Expert Advice Before You Invest, Import, Export or Expand.
            </p>
          </div>

          {/* Right: Contacts */}
          <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6">
            {/* Phones */}
            <div className="flex items-center gap-2 text-sm text-slate-300">
              <Phone className="w-4 h-4 text-[#d4a520] shrink-0" />
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                <a
                  href="tel:+251929243367"
                  className="hover:text-white transition-colors"
                >
                  +251 929 243 367
                </a>
                <span className="text-slate-600">|</span>
                <a
                  href="tel:+251904944444"
                  className="hover:text-white transition-colors"
                >
                  +251 904 944 444
                </a>
                <span className="text-slate-600">|</span>
                <a
                  href="tel:+251967732753"
                  className="hover:text-white transition-colors"
                >
                  +251 967 732 753
                </a>
              </div>
            </div>

            {/* Email */}
            <a
              href="mailto:consultancy@tradethiopia.com"
              className="flex items-center gap-2 text-xs text-slate-300 hover:text-white transition-colors"
            >
              <Mail className="w-4 h-4 text-[#d4a520] shrink-0" />
              consultancy@tradethiopia.com
            </a>

            {/* Website */}
            <a
              href="https://tradethiopia.com"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 text-xs text-slate-300 hover:text-white transition-colors"
            >
              <Globe className="w-4 h-4 text-[#d4a520] shrink-0" />
              tradethiopia.com
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
