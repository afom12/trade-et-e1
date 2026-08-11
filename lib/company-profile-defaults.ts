export function deriveCompanyProfileDefaults(company: {
  displayName: string;
  businessTrack: "international_b2b" | "local_ecommerce" | "global";
  city?: string | null;
  region?: string | null;
  countryCode: string;
  status: string;
  productsCount: number;
}) {
  const location = [company.city, company.region, company.countryCode].filter(Boolean).join(", ");
  const supplierType = company.businessTrack === "international_b2b"
    ? "international B2B supplier"
    : company.businessTrack === "local_ecommerce"
      ? "local wholesale supplier"
      : "global marketplace supplier";
  const verified = company.status === "VERIFIED" ? "Verified " : "";
  const article = supplierType.startsWith("international") ? "an" : "a";
  const catalog =
    company.productsCount > 0
      ? ` Browse ${company.productsCount} approved ${company.productsCount === 1 ? "listing" : "listings"} on its TradeEthiopia profile.`
      : " Product and capability details will be added as the company completes its profile.";

  return {
    tagline: `${verified}${supplierType}${location ? ` in ${location}` : ""}`,
    description: `${company.displayName} is listed on TradeEthiopia as ${article} ${supplierType}${location ? ` based in ${location}` : ""}.${catalog}`,
  };
}
