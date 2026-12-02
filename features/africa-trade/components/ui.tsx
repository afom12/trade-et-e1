import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Boxes,
  Building2,
  Car,
  CircleDashed,
  Cpu,
  Cog,
  Factory,
  FlaskConical,
  Gem,
  Shirt,
  Sparkles,
  Sprout,
  UtensilsCrossed,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { CountryFlag } from "@/components/country-flag";
import { countryName } from "../data/countries";
import { safeImageUrl } from "../data/mappers";

/**
 * Small presentational building blocks shared by every Africa Trade page.
 * Typography and colours follow the TradeEthiopia homepage conventions
 * (uppercase tracked eyebrow, #11181c titles, #144f33 links), expressed
 * through the Africa tokens in app/globals.css so dark mode keeps working.
 */

export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  agriculture: Sprout,
  "food-beverage": UtensilsCrossed,
  machinery: Cog,
  textiles: Shirt,
  leather: Boxes,
  construction: Factory,
  minerals: Gem,
  energy: Zap,
  chemicals: FlaskConical,
  electronics: Cpu,
  automotive: Car,
  beauty: Sparkles,
  other: CircleDashed,
};

export function SectionHeader({
  eyebrow,
  title,
  description,
  action,
  id,
  as: Heading = "h2",
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: { href: string; label: string };
  id?: string;
  as?: "h1" | "h2";
}) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow ? (
          <p className="mb-1 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{eyebrow}</p>
        ) : null}
        <Heading id={id} className="text-lg font-bold leading-tight tracking-tight text-foreground sm:text-xl">
          {title}
        </Heading>
        {description ? <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {action ? (
        <Link
          href={action.href}
          className="group inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-africa-ink hover:underline"
        >
          {action.label}
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </Link>
      ) : null}
    </div>
  );
}

/** Flag + country name. The flag is decorative; the name carries the meaning. */
export function CountryLabel({ code, name, className = "" }: { code: string; name?: string; className?: string }) {
  if (!code) return null;
  return (
    <span className={`inline-flex min-w-0 items-center gap-1.5 ${className}`}>
      <span aria-hidden="true" className="inline-flex shrink-0">
        <CountryFlag code={code} width={18} height={12} className="h-3 w-[18px] shrink-0 rounded-[2px] ring-1 ring-black/5" />
      </span>
      <span className="truncate">{name ?? countryName(code)}</span>
    </span>
  );
}

/**
 * Verification state in words and shape, never colour alone. "Verified" only
 * when the platform's verification flow approved the company.
 */
export function VerificationBadge({ verified, size = "sm" }: { verified: boolean; size?: "sm" | "md" }) {
  const scale = size === "md" ? "px-2.5 py-1 text-xs" : "px-2 py-0.5 text-[11px]";
  return verified ? (
    <span className={`inline-flex items-center gap-1 rounded-full bg-africa-soft font-semibold text-africa-ink ring-1 ring-africa-line ${scale}`}>
      <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
      Verified supplier
    </span>
  ) : (
    <span className={`inline-flex items-center gap-1 rounded-full border border-dashed border-border font-medium text-muted-foreground ${scale}`}>
      <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
      Not yet verified
    </span>
  );
}

/** Company logo when the company uploaded one, otherwise its initials. */
export function SupplierAvatar({ name, logoUrl, size = 48 }: { name: string; logoUrl: string | null; size?: number }) {
  const logo = safeImageUrl(logoUrl);
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
  return (
    <div
      className="relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-africa-line bg-africa-soft text-sm font-bold text-africa-ink"
      style={{ width: size, height: size }}
    >
      {logo ? (
        <Image src={logo} alt="" fill sizes={`${size}px`} className="object-contain p-1.5" />
      ) : (
        <span aria-hidden="true">{initials || "?"}</span>
      )}
    </div>
  );
}

/** Primary and secondary action styles, shared so buttons look the same everywhere. */
export const buttonStyles = {
  primary:
    "inline-flex items-center justify-center gap-2 rounded-lg bg-africa px-4 font-semibold text-africa-foreground shadow-sm transition-colors hover:bg-[#0f3d27] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-africa focus-visible:ring-offset-2 disabled:opacity-60 dark:hover:bg-[#a6dc3c]",
  secondary:
    "inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 font-semibold text-foreground transition-colors hover:border-africa/40 hover:bg-africa-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-africa focus-visible:ring-offset-2",
} as const;

export const fieldStyles =
  "w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus:border-africa focus:outline-none focus:ring-2 focus:ring-africa/20";
