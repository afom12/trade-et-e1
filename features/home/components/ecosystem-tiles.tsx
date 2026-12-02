import Link from "next/link";
import Image from "next/image";

const ecosystemServices = [
  {
    logo: "/logo-only/Ethio-International Expo-short.png",
    title: "Ethio-International Expo",
    subtitle: "Join global buyers & exhibitors",
    cta: "Learn More",
    href: "http://ethiointernationalexpo.com/",
  },
  {
    logo: "/logo-only/Tesbinn-short-logo.png",
    title: "TESBINN Training",
    subtitle: "Build Skills. Grow Business",
    cta: "Explore Courses",
    href: "https://tesbinn.com",
  },
  {
    logo: "/logo-only/Enisra-short-logo.png",
    title: "Enisra Jobs",
    subtitle: "Find Jobs, Hire Talent.",
    cta: "Find Jobs",
    href: "https://enisra.com",
  },
  {
    logo: "/logo-only/Import Export-short-logo.png",
    title: "Import Export Deals",
    subtitle: "Discover Verified Trade Deals",
    cta: "View Deals",
    href: "/marketplace/b2b/products",
  },
  {
    logo: "/logo-only/TEM E-commerce-short-logo.png",
    title: "TEM E-Commerce",
    subtitle: "B2C Digital Marketplace",
    cta: "Shop Now",
    href: "/marketplace/local/products",
  },
];

export function EcosystemTiles() {
  return (
    <section aria-label="TradeEthiopia ecosystem" className="w-full min-w-0">
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3 lg:grid-cols-5">
        {ecosystemServices.map((service) => (
          <Link
            key={service.title}
            href={service.href}
            className="group flex items-center gap-3 rounded-[18px] border border-[#edf0ee] bg-white p-3 shadow-[0_2px_10px_rgba(0,0,0,0.03)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#144f33]/30 hover:shadow-md sm:rounded-[22px] sm:p-3.5"
          >
            {/* Logo tile */}
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] bg-[#eef7f2] transition-colors duration-200 group-hover:bg-[#e2f1e9] sm:h-11 sm:w-11">
              <Image
                src={service.logo}
                alt={service.title}
                width={36}
                height={36}
                className="h-7 w-7 object-contain sm:h-8 sm:w-8"
              />
            </div>

            {/* Text */}
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-bold leading-snug text-[#141d18] transition-colors group-hover:text-[#144f33] sm:text-[13px]">
                {service.title}
              </p>
              <p className="mt-0.5 truncate text-[10px] font-normal leading-normal text-[#6b7570] sm:text-[11px]">
                {service.subtitle}
              </p>
              <p className="mt-1 text-[10.5px] font-semibold text-[#144f33] group-hover:underline sm:text-[11px]">
                {service.cta} →
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
