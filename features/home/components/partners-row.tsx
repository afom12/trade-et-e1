import Image from "next/image";

const partnerLogos = [
  "/Partners/p1.png",
  "/Partners/p2.png",
  "/Partners/p3.png",
  "/Partners/p4.png",
  "/Partners/p5.png",
  "/Partners/p6.png",
  "/Partners/p7.png",
  "/Partners/p8.png",
  "/Partners/p9.png",
  "/Partners/p10.png",
  "/Partners/p11.png",
  "/Partners/p12.png",
  "/Partners/p13.png",
  "/Partners/p14.png",
];

type PartnersRowProps = {
  /**
   * `band` (default) is the full-width strip used on the marketplace, global and
   * consultancy pages. `card` is the homepage strip: no background, logos sway
   * side to side, and the page supplies the gutters.
   */
  variant?: "band" | "card";
};

export function PartnersRow({ variant = "band" }: PartnersRowProps) {
  // Duplicate the logos for a continuous seamless marquee scroll
  const marqueeLogos = [...partnerLogos, ...partnerLogos, ...partnerLogos];

  // Infinite Scrolling LogMarquee
  const marquee = (
    <div
      className="relative flex-1 overflow-hidden"
      style={{
        WebkitMaskImage: "linear-gradient(to right, transparent, white 15%, white 85%, transparent)",
        maskImage: "linear-gradient(to right, transparent, white 15%, white 85%, transparent)",
      }}
    >
      <div className="animate-marquee gap-8 items-center py-1">
        {marqueeLogos.map((logoUrl, idx) => (
          <div
            key={`${logoUrl}-${idx}`}
            className="relative h-7 w-20 lg:h-10 lg:w-24 flex-shrink-0 opacity-80 hover:opacity-100 hover:scale-105 transition-all duration-300"
          >
            <Image
              src={logoUrl}
              alt="Partner logo"
              fill
              className="object-contain"
              sizes="96px"
            />
          </div>
        ))}
      </div>
    </div>
  );

  if (variant === "card") {
    return (
      <section
        aria-label="Our partners and collaborators"
        className="overflow-hidden rounded-[22px] border border-[#edf0ee] bg-white px-4 py-4 lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-6">
          <div className="shrink-0">
            {/* Single line on mobile, stacked on desktop */}
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#5a6e60] lg:hidden">
              Our Partners &amp; Collaborators
            </p>
            <div className="hidden lg:block">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#5a6e60]">
                Our Partners &amp;
              </p>
              <p className="text-[14px] font-bold leading-tight tracking-tight text-[#11181c]">
                Collaborators
              </p>
            </div>
          </div>
          {/*
            Logos glide from one side to the other and back. The track is
            translated by (its own width - the viewport width), so the first and
            last logo each reach an edge. mix-blend-multiply lets logos that have
            a white background sit directly on the page background.
          */}
          <div
            className="partners-sway-viewport relative min-w-0 flex-1 overflow-hidden"
            style={{
              WebkitMaskImage: "linear-gradient(to right, transparent, white 8%, white 92%, transparent)",
              maskImage: "linear-gradient(to right, transparent, white 8%, white 92%, transparent)",
            }}
          >
            <div className="partners-sway flex w-max items-center gap-8 py-1">
              {partnerLogos.map((logoUrl) => (
                <div
                  key={logoUrl}
                  className="relative h-7 w-20 shrink-0 opacity-80 mix-blend-multiply transition-all duration-300 hover:scale-105 hover:opacity-100 lg:h-10 lg:w-24"
                >
                  <Image src={logoUrl} alt="Partner logo" fill className="object-contain" sizes="96px" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="border-t border-gray-200 bg-gray-50/50 py-3 lg:py-6 overflow-hidden">
      <div className="mx-auto max-w-[1500px] px-4 sm:px-6 lg:px-10">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
          {/* Section Label (hidden on mobile) */}
          <div className="hidden flex-shrink-0 text-center lg:block lg:text-left">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
              Our Partners &
            </p>
            <p className="text-sm font-semibold text-[#0c244b] leading-tight">
              Collaborators
            </p>
          </div>

          {marquee}
        </div>
      </div>
    </section>
  );
}
