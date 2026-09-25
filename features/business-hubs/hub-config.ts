export const TELEGRAM_COMMUNITY_URL = "https://t.me/+1EcMSvRR7lVhMjZk";
export const WHATSAPP_CONTACT_NUMBER = "251904944444";

export const hubNeeds = [
  { label: "Products", options: ["Clothes", "Cosmetics", "Human Hair", "Shoes", "Bags & Accessories", "Electronics", "Machinery", "Coffee Equipment", "Other Products"] },
  { label: "Services", options: ["Cargo & Delivery", "Sourcing Agent", "Translator / Interpreter", "Business Guide", "Hotel / Accommodation", "Shipping", "Import / Export Assistance", "Other Services"] },
  { label: "Traveler marketplace", options: ["I am in this location", "I am coming to Ethiopia", "I am traveling to this location", "I need something from this location", "I can carry permitted items", "I need someone to bring an item"] },
] as const;

export const hubIntents = ["I Need Something", "I Have Something", "I Am Traveling", "I Can Deliver", "I Need a Business Partner", "I Am a Supplier"] as const;

export type HubConfig = { slug: string; name: string; code: string; image: string; cities: readonly string[] };

export const businessHubConfigs: readonly HubConfig[] = [
  { slug: "china", name: "China", code: "CN", image: "/images/hubs/china.jpg", cities: ["Guangzhou", "Yiwu", "Shenzhen", "Beijing", "Shanghai", "Other"] },
  { slug: "dubai-uae", name: "Dubai / UAE", code: "AE", image: "/images/hubs/dubai.jpg", cities: ["Dubai", "Abu Dhabi", "Sharjah", "Ajman", "Other"] },
  { slug: "turkiye", name: "Türkiye", code: "TR", image: "/images/hubs/turkiye.jpg", cities: ["Istanbul", "Ankara", "Izmir", "Bursa", "Other"] },
  { slug: "south-africa", name: "South Africa", code: "ZA", image: "/images/hubs/south-africa.jpg", cities: ["Johannesburg", "Cape Town", "Durban", "Pretoria", "Other"] },
  { slug: "thailand", name: "Thailand", code: "TH", image: "/images/hubs/thailand.jpg", cities: ["Bangkok", "Chiang Mai", "Phuket", "Pattaya", "Other"] },
  { slug: "saudi-arabia", name: "Saudi Arabia", code: "SA", image: "/images/hubs/saudi-arabia.jpg", cities: ["Riyadh", "Jeddah", "Dammam", "Makkah", "Other"] },
  { slug: "united-states", name: "U.S.", code: "US", image: "/images/hubs/united-states.jpg", cities: ["Washington, D.C.", "New York", "Los Angeles", "Dallas", "Atlanta", "Other"] },
  { slug: "europe", name: "Europe", code: "EU", image: "/images/hubs/europe.jpg", cities: ["London", "Frankfurt", "Paris", "Rome", "Amsterdam", "Other"] },
  { slug: "africa", name: "Africa", code: "AF", image: "/images/hubs/africa.jpg", cities: ["Addis Ababa", "Nairobi", "Lagos", "Accra", "Cairo", "Other"] },
];

export function getBusinessHub(slug: string) {
  return businessHubConfigs.find((hub) => hub.slug === slug);
}

export function buildTelegramRequest({ country, city, category, intent }: { country: string; city: string; category: string; intent: string }) {
  const hashtag = (value: string) => value.replace(/[^a-zA-Z0-9]/g, "");

  return [
    `${country.toUpperCase()} ↔ ETHIOPIA COMMUNITY REQUEST`,
    "",
    `Location: ${city}`,
    `Category: ${category}`,
    `Intent: ${intent}`,
    "Contact: Telegram DM",
    "",
    `#${hashtag(country)} #${hashtag(city)} #${hashtag(category)} #TradeEthiopia`,
  ].join("\n");
}
