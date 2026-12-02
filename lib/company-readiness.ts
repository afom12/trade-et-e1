import type { Prisma } from "@/app/generated/prisma/client";

/**
 * Company profile readiness: what a company profile still needs to be
 * complete, and how complete it is overall.
 *
 * One rule set drives the admin setup journey, the admin suppliers list, the
 * dashboard and the public supplier lists, so "complete" means the same thing
 * everywhere. Public lists show every verified company with complete profiles
 * first (lib/company-readiness-data.ts, decision 2026-11-16); recommended
 * items only raise the completeness score.
 *
 * Client-safe: type-only Prisma import.
 */

export type ReadinessStepId =
  | "brand"
  | "media"
  | "operations"
  | "export"
  | "credibility"
  | "contact"
  | "owner"
  | "products"
  | "verification";

/** The profile-editor sections a step maps to (the rest have their own panels). */
export const EDITOR_STEP_IDS = ["brand", "media", "operations", "export", "credibility", "contact"] as const;
export type EditorStepId = (typeof EDITOR_STEP_IDS)[number];

export function isEditorStep(step: string): step is EditorStepId {
  return (EDITOR_STEP_IDS as readonly string[]).includes(step);
}

export type CompanyReadinessInput = {
  status: string;
  tagline: string | null;
  description: string | null;
  logoUrl: string | null;
  bannerUrl: string | null;
  aboutImageUrl: string | null;
  yearEstablished: number | null;
  employeeCount: string | null;
  operatingHours: string | null;
  whyBuyReasons: string | null;
  exportMarkets: string | null;
  exportCapabilities: string | null;
  shippingTerms: string | null;
  paymentTerms: string | null;
  certifications: string | null;
  phone: string | null;
  email: string | null;
  city: string | null;
  addressLine1: string | null;
  /** Active OWNER members (people who can sign in and manage the company). */
  activeOwners: number;
  /** Approved B2B + Local listings. */
  approvedProducts: number;
};

export type ReadinessItem = {
  key: string;
  label: string;
  done: boolean;
  /** Required items must all be done before the company is listed publicly. */
  required: boolean;
};

export type ReadinessStep = {
  id: ReadinessStepId;
  title: string;
  items: ReadinessItem[];
  done: boolean;
};

export type CompanyReadiness = {
  steps: ReadinessStep[];
  /** Done items / all items, 0-100. */
  percent: number;
  /** Every required item is done: the company may appear in public featured lists. */
  publicReady: boolean;
  /** Required items still open, in step order. */
  missingRequired: ReadinessItem[];
};

const filled = (value: string | number | null | undefined) =>
  typeof value === "number" ? Number.isFinite(value) : Boolean(value && value.trim());

export function getCompanyReadiness(c: CompanyReadinessInput): CompanyReadiness {
  const item = (key: string, label: string, done: boolean, required = false): ReadinessItem => ({
    key,
    label,
    done,
    required,
  });

  const raw: Array<Omit<ReadinessStep, "done">> = [
    {
      id: "brand",
      title: "About & identity",
      items: [
        item("tagline", "Tagline", filled(c.tagline), true),
        item("description", "About us description", filled(c.description), true),
      ],
    },
    {
      id: "media",
      title: "Logo & storefront images",
      items: [
        item("logoUrl", "Company logo", filled(c.logoUrl), true),
        item("bannerUrl", "Hero banner", filled(c.bannerUrl)),
        item("aboutImageUrl", "Facility photo", filled(c.aboutImageUrl)),
      ],
    },
    {
      id: "operations",
      title: "Company facts",
      items: [
        item("yearEstablished", "Year established", filled(c.yearEstablished)),
        item("employeeCount", "Team size", filled(c.employeeCount)),
        item("operatingHours", "Operating hours", filled(c.operatingHours)),
        item("whyBuyReasons", "Why buy from us", filled(c.whyBuyReasons)),
      ],
    },
    {
      id: "export",
      title: "Export & logistics",
      items: [
        item("exportMarkets", "Export markets", filled(c.exportMarkets)),
        item("exportCapabilities", "Export capabilities", filled(c.exportCapabilities)),
        item("shippingTerms", "Shipping terms", filled(c.shippingTerms)),
        item("paymentTerms", "Payment terms", filled(c.paymentTerms)),
      ],
    },
    {
      id: "credibility",
      title: "Certifications",
      items: [item("certifications", "Certifications", filled(c.certifications))],
    },
    {
      id: "contact",
      title: "Contact & address",
      items: [
        item("contact", "Phone or email", filled(c.phone) || filled(c.email), true),
        item("city", "City", filled(c.city), true),
        item("addressLine1", "Street address", filled(c.addressLine1)),
      ],
    },
    {
      id: "owner",
      title: "Owner account",
      items: [item("owner", "Owner can sign in", c.activeOwners > 0)],
    },
    {
      id: "products",
      title: "Products",
      items: [item("approvedProduct", "At least one approved product", c.approvedProducts > 0, true)],
    },
    {
      id: "verification",
      title: "Verification",
      items: [item("verified", "Company verified", c.status === "VERIFIED", true)],
    },
  ];

  const steps = raw.map((step) => ({ ...step, done: step.items.every((i) => i.done) }));
  const all = steps.flatMap((step) => step.items);
  const missingRequired = all.filter((i) => i.required && !i.done);

  return {
    steps,
    percent: Math.round((all.filter((i) => i.done).length / all.length) * 100),
    publicReady: missingRequired.length === 0,
    missingRequired,
  };
}

/** A text column holding something other than NULL or an empty string. */
type OptionalTextField = "tagline" | "description" | "logoUrl" | "city" | "phone" | "email";
const present = (field: OptionalTextField): Prisma.CompanyWhereInput[] => [
  { [field]: { not: null } } as Prisma.CompanyWhereInput,
  { NOT: { [field]: "" } as Prisma.CompanyWhereInput },
];

/**
 * Prisma filter matching `getCompanyReadiness(...).publicReady` (a complete
 * profile): verified, with tagline, description, logo, city, a phone or
 * email, and at least one approved listing. Used for counts (admin
 * dashboard); public lists order by it rather than filter on it.
 */
export const PUBLIC_READY_COMPANY_WHERE: Prisma.CompanyWhereInput = {
  status: "VERIFIED",
  AND: [
    ...present("tagline"),
    ...present("description"),
    ...present("logoUrl"),
    ...present("city"),
    { OR: [{ AND: present("phone") }, { AND: present("email") }] },
    {
      OR: [
        { b2bProducts: { some: { status: "APPROVED" } } },
        { localProducts: { some: { status: "APPROVED" } } },
      ],
    },
  ],
};
