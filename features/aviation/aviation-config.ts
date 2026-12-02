/**
 * Static configuration for the Aviation & Aircraft sector hub.
 *
 * Shared by the public pages, the enquiry API validation, and the admin
 * moderation screen so every surface agrees on slugs and labels.
 */

export const AVIATION_HUB_IMAGE = "/images/hubs/aviation-hub.jpg";

export const AVIATION_NOTICE =
  "TradeEthiopia provides aviation introductions and marketplace services. All companies, aircraft, documents and transaction terms remain subject to independent verification.";

export const AVIATION_SUCCESS_MESSAGE =
  "Thank you. Your submission is pending review. A TradeEthiopia administrator will check it and contact you. Nothing is published until approved.";

/** Hidden spam-trap input on the enquiry form; real visitors leave it empty. */
export const AVIATION_HONEYPOT_FIELD = "website";

export const AVIATION_CATEGORIES = [
  { slug: "sale", label: "Aircraft for Sale", chip: "Sale" },
  { slug: "lease", label: "Aircraft for Lease", chip: "Lease" },
  { slug: "acmi", label: "ACMI / Wet Lease", chip: "ACMI" },
  { slug: "charter", label: "Charter Services", chip: "Charter" },
  { slug: "cargo", label: "Cargo Aircraft", chip: "Cargo" },
  { slug: "parts", label: "Aircraft Parts and Maintenance", chip: "Parts" },
  { slug: "training", label: "Aviation Training", chip: "Training" },
  { slug: "partnerships", label: "Aviation Partnerships", chip: "Partnerships" },
] as const;

export type AviationCategorySlug = (typeof AVIATION_CATEGORIES)[number]["slug"];

export const AVIATION_CATEGORY_SLUGS = AVIATION_CATEGORIES.map((category) => category.slug) as [
  AviationCategorySlug,
  ...AviationCategorySlug[],
];

export function getAviationCategory(slug: string | null | undefined) {
  return AVIATION_CATEGORIES.find((category) => category.slug === slug);
}

export const AVIATION_REQUEST_TYPES = [
  { value: "requirement", label: "Find / Need" },
  { value: "listing", label: "List offer" },
  { value: "enquiry", label: "Ask question" },
] as const;

export type AviationRequestTypeValue = (typeof AVIATION_REQUEST_TYPES)[number]["value"];

export function parseAviationRequestType(value: string | null | undefined): AviationRequestTypeValue {
  return AVIATION_REQUEST_TYPES.some((type) => type.value === value)
    ? (value as AviationRequestTypeValue)
    : "requirement";
}

/** Deal types a visitor can pick on the enquiry form. */
export const AVIATION_DEAL_TYPES = ["Sale", "Lease", "ACMI", "Charter"] as const;

/** Listings also cover parts, training and partnerships, which are not sale/lease deals. */
export const AVIATION_LISTING_DEAL_TYPES = [...AVIATION_DEAL_TYPES, "Service", "Partnership"] as const;

export const AVIATION_BUDGET_RANGES = [
  "Under $1M",
  "$1M–$5M",
  "$5M–$20M",
  "$20M+",
  "Prefer not to say",
] as const;

export const AVIATION_UPLOAD_LIMITS = {
  maxFiles: 5,
  maxFileBytes: 10 * 1024 * 1024,
  mimeTypes: ["application/pdf", "image/jpeg", "image/png"],
  accept: ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png",
} as const;

export type AviationRegion = "africa" | "europe" | "middle-east" | "asia" | "americas" | "oceania";

export const AVIATION_REGIONS: readonly { slug: AviationRegion; label: string }[] = [
  { slug: "africa", label: "Africa" },
  { slug: "europe", label: "Europe" },
  { slug: "middle-east", label: "Middle East" },
  { slug: "asia", label: "Asia" },
  { slug: "americas", label: "Americas" },
  { slug: "oceania", label: "Oceania" },
];

type AviationCountry = { name: string; region: AviationRegion; hub?: string; aliases?: readonly string[] };

const byRegion = (region: AviationRegion, names: readonly (string | Omit<AviationCountry, "region">)[]): AviationCountry[] =>
  names.map((entry) => (typeof entry === "string" ? { name: entry, region } : { ...entry, region }));

/**
 * Every UN member state plus a few widely used territories, used for listing
 * countries, filters and the form's suggestions. `hub` ties a country to its
 * /business-hubs/<slug> page; `aliases` cover common short names (UAE, USA…).
 */
export const AVIATION_COUNTRIES: readonly AviationCountry[] = [
  ...byRegion("africa", [
    "Algeria", "Angola", "Benin", "Botswana", "Burkina Faso", "Burundi", "Cabo Verde", "Cameroon",
    "Central African Republic", "Chad", "Comoros", { name: "Congo", aliases: ["Republic of the Congo"] },
    { name: "Democratic Republic of the Congo", aliases: ["DRC", "DR Congo"] }, { name: "Côte d'Ivoire", aliases: ["Ivory Coast"] },
    "Djibouti", "Egypt", "Equatorial Guinea", "Eritrea", { name: "Eswatini", aliases: ["Swaziland"] }, "Ethiopia",
    "Gabon", "Gambia", "Ghana", "Guinea", "Guinea-Bissau", "Kenya", "Lesotho", "Liberia", "Libya", "Madagascar",
    "Malawi", "Mali", "Mauritania", "Mauritius", "Morocco", "Mozambique", "Namibia", "Niger", "Nigeria", "Rwanda",
    "São Tomé and Príncipe", "Senegal", "Seychelles", "Sierra Leone", "Somalia", { name: "South Africa", hub: "south-africa" },
    "South Sudan", "Sudan", "Tanzania", "Togo", "Tunisia", "Uganda", "Zambia", "Zimbabwe",
  ]),
  ...byRegion("europe", [
    "Albania", "Andorra", "Austria", "Belarus", "Belgium", "Bosnia and Herzegovina", "Bulgaria", "Croatia", "Cyprus",
    { name: "Czechia", aliases: ["Czech Republic"] }, "Denmark", "Estonia", "Finland", "France", "Germany", "Greece",
    "Hungary", "Iceland", "Ireland", "Italy", "Kosovo", "Latvia", "Liechtenstein", "Lithuania", "Luxembourg", "Malta",
    "Moldova", "Monaco", "Montenegro", { name: "Netherlands", aliases: ["Holland"] }, "North Macedonia", "Norway",
    "Poland", "Portugal", "Romania", { name: "Russia", aliases: ["Russian Federation"] }, "San Marino", "Serbia",
    "Slovakia", "Slovenia", "Spain", "Sweden", "Switzerland", { name: "Türkiye", hub: "turkiye", aliases: ["Turkey", "Turkiye"] },
    "Ukraine", { name: "United Kingdom", aliases: ["UK", "Britain", "Great Britain", "England"] }, "Vatican City",
  ]),
  ...byRegion("middle-east", [
    "Bahrain", "Iran", "Iraq", "Israel", "Jordan", "Kuwait", "Lebanon", "Oman", "Palestine", "Qatar",
    { name: "Saudi Arabia", hub: "saudi-arabia", aliases: ["KSA"] }, "Syria",
    { name: "United Arab Emirates", hub: "dubai-uae", aliases: ["UAE", "Dubai", "Abu Dhabi", "Emirates"] }, "Yemen",
  ]),
  ...byRegion("asia", [
    "Afghanistan", "Armenia", "Azerbaijan", "Bangladesh", "Bhutan", "Brunei", "Cambodia", { name: "China", hub: "china", aliases: ["PRC"] },
    "Georgia", { name: "Hong Kong", aliases: ["Hong Kong SAR"] }, "India", "Indonesia", "Japan", "Kazakhstan", "Kyrgyzstan",
    "Laos", "Macau", "Malaysia", "Maldives", "Mongolia", { name: "Myanmar", aliases: ["Burma"] }, "Nepal",
    { name: "North Korea", aliases: ["DPRK"] }, "Pakistan", "Philippines", "Singapore", { name: "South Korea", aliases: ["Korea"] },
    "Sri Lanka", "Taiwan", "Tajikistan", { name: "Thailand", hub: "thailand" }, "Timor-Leste", "Turkmenistan", "Uzbekistan", "Vietnam",
  ]),
  ...byRegion("americas", [
    "Antigua and Barbuda", "Argentina", "Bahamas", "Barbados", "Belize", "Bolivia", "Brazil", "Canada", "Chile",
    "Colombia", "Costa Rica", "Cuba", "Dominica", "Dominican Republic", "Ecuador", "El Salvador", "Grenada",
    "Guatemala", "Guyana", "Haiti", "Honduras", "Jamaica", "Mexico", "Nicaragua", "Panama", "Paraguay", "Peru",
    "Puerto Rico", "Saint Kitts and Nevis", "Saint Lucia", "Saint Vincent and the Grenadines", "Suriname",
    "Trinidad and Tobago", { name: "United States", hub: "united-states", aliases: ["USA", "US", "U.S.", "America"] },
    "Uruguay", "Venezuela",
  ]),
  ...byRegion("oceania", [
    "Australia", "Fiji", "Kiribati", "Marshall Islands", "Micronesia", "Nauru", "New Zealand", "Palau",
    "Papua New Guinea", "Samoa", "Solomon Islands", "Tonga", "Tuvalu", "Vanuatu",
  ]),
];

const normalise = (value: string) =>
  value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Finds a country by its name, a common alias, or its business-hub slug. */
export function findAviationCountry(value: string | null | undefined) {
  const needle = value ? normalise(value) : "";
  if (!needle) return undefined;
  return AVIATION_COUNTRIES.find(
    (country) =>
      country.hub === value?.trim().toLowerCase() ||
      normalise(country.name) === needle ||
      country.aliases?.some((alias) => normalise(alias) === needle),
  );
}

/** Country names whose name or alias contains the search text (for free-text search). */
export function searchAviationCountries(text: string): string[] {
  const needle = normalise(text);
  if (needle.length < 2) return [];
  return AVIATION_COUNTRIES.filter(
    (country) =>
      normalise(country.name).includes(needle) ||
      country.aliases?.some((alias) => normalise(alias) === needle || (needle.length >= 4 && normalise(alias).includes(needle))),
  ).map((country) => country.name);
}

/**
 * Resolves a `?country=` value — a region, business-hub slug, country name or
 * alias — to the listing country names it should match. Null means no filter.
 */
export function resolveAviationCountryFilter(value: string | null | undefined): { label: string; names: string[] } | null {
  const raw = value?.trim();
  if (!raw) return null;

  const region = AVIATION_REGIONS.find((candidate) => candidate.slug === raw.toLowerCase() || normalise(candidate.label) === normalise(raw));
  if (region) {
    return {
      label: region.label,
      names: AVIATION_COUNTRIES.filter((country) => country.region === region.slug).map((country) => country.name),
    };
  }

  const country = findAviationCountry(raw);
  if (country) return { label: country.name, names: [country.name] };

  return { label: raw, names: [raw] };
}
