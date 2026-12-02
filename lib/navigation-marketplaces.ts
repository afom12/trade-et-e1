import {
  Store,
  Earth,
  Globe,
  Handshake,
  Briefcase,
  Building2,
  GraduationCap,
  Plane,
  Compass,
  Coffee,
  Tv,
  type LucideIcon,
} from "lucide-react";

export type PlatformMarketplaceItem = {
  key: string;
  label: string;
  href: string;
  icon: LucideIcon;
  matches: (path: string) => boolean;
};

export type EcosystemSisterLink = {
  icon: LucideIcon;
  label: string;
  href: string;
  external?: boolean;
};

export const platformMarketplaces: PlatformMarketplaceItem[] = [
  {
    key: "local",
    label: "Local Market",
    href: "/marketplace/local/products",
    icon: Store,
    matches: (path: string) => path.startsWith("/marketplace/local") && !path.startsWith("/marketplace/local/wholesale"),
  },
  {
    key: "local_b2b",
    label: "Local B2B",
    href: "/marketplace/local/wholesale/products",
    icon: Building2,
    matches: (path: string) => path.startsWith("/marketplace/local/wholesale"),
  },
  {
    key: "africa",
    label: "African Market",
    href: "/marketplace/africa/products",
    icon: Earth,
    matches: (path: string) => path.startsWith("/marketplace/africa"),
  },
  {
    key: "global",
    label: "Global Market",
    href: "/global/products",
    icon: Globe,
    matches: (path: string) => path.startsWith("/global"),
  },
  {
    key: "b2b",
    label: "International B2B",
    href: "/marketplace/b2b/products",
    icon: Handshake,
    matches: (path: string) => path.startsWith("/marketplace/b2b") || path.startsWith("/b2b"),
  },
  {
    key: "consultancy",
    label: "Consultancy",
    href: "/consultancy",
    icon: Briefcase,
    matches: (path: string) => path.startsWith("/consultancy"),
  },
];

export const sisterEcosystemLinks: EcosystemSisterLink[] = [
  { icon: GraduationCap, label: "Tesbinn Training", href: "https://tesbinn.com", external: true },
  { icon: Briefcase, label: "Enisra Jobs", href: "https://enisra.com", external: true },
  { icon: Plane, label: "Expo", href: "https://ethiointernationalexpo.com/", external: true },
  { icon: Compass, label: "ShebaLandTour", href: "https://www.shebalandtour.com", external: true },
  { icon: Coffee, label: "BunaTale Coffee", href: "https://www.bunatalecoffee.com", external: true },
  { icon: Tv, label: "TradEx TV Media", href: "https://www.tradextv.com", external: true },
];

/**
 * Filters out the currently active marketplace so that when browsing a specific marketplace/page,
 * that page is no longer visible or highlighted in the slide bar.
 */
export function getFilteredMarketplaces(pathname?: string | null): PlatformMarketplaceItem[] {
  const currentPath = pathname || "";
  return platformMarketplaces.filter((m) => !m.matches(currentPath));
}
