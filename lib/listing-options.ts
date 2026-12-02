/**
 * Single source of truth for the option sets a supplier picks from when posting
 * or editing a listing. Shared by the Post Product wizard and the My Listings
 * editor so the two surfaces can't drift apart.
 */

export const B2B_CATEGORIES = [
  { id: 1, name: "Coffee" },
  { id: 2, name: "Oilseeds (Sesame, Niger, Linseed)" },
  { id: 3, name: "Pulses & Legumes" },
  { id: 4, name: "Spices (Turmeric, Ginger, Cardamom)" },
  { id: 5, name: "Cereals & Grains" },
  { id: 6, name: "Leather & Hides" },
  { id: 7, name: "Textiles & Garments" },
  { id: 8, name: "Flowers & Horticulture" },
  { id: 9, name: "Minerals & Mining" },
  { id: 10, name: "Machinery & Equipment" },
  { id: 11, name: "Food & Beverages" },
  { id: 12, name: "Chemicals & Plastics" },
  { id: 13, name: "Construction Materials" },
  { id: 14, name: "Energy & Power" },
  { id: 15, name: "Other" },
] as const;

export const QUALITY_GRADES = [
  "Grade 1",
  "Grade 2",
  "Grade 3",
  "Premium",
  "Standard",
  "Organic Certified",
  "Custom",
] as const;

export const PAYMENT_TERMS = [
  "LC (Letter of Credit)",
  "TT (Telegraphic Transfer)",
  "Escrow",
  "CAD (Cash Against Documents)",
  "Negotiable",
] as const;

export const CURRENCIES = ["USD", "ETB", "EUR"] as const;

export const LOCAL_CATEGORIES = [
  "Bulk Grains & Produce",
  "Agriculture & Farming Tools",
  "Textiles & Garments",
  "Construction Materials",
  "Electronics",
  "Handicrafts",
  "Packaging Materials",
  "Vehicles & Machinery",
  "Other",
] as const;

export const LOCAL_UNITS = ["QUINTAL", "CARTON", "PIECE", "SET", "KG"] as const;

export const LOCAL_CONDITIONS = ["Brand New", "Like New", "Refurbished", "Used"] as const;

/** Statuses a listing can be filtered by in My Listings. */
export const LISTING_STATUSES = [
  "DRAFT",
  "PENDING",
  "APPROVED",
  "REJECTED",
  "ARCHIVED",
] as const;

export type ListingStatus = (typeof LISTING_STATUSES)[number];

export function isListingStatus(value: string): value is ListingStatus {
  return (LISTING_STATUSES as readonly string[]).includes(value);
}

/** Listings in these states occupy a slot against the company's package cap. */
export const ACTIVE_LISTING_STATUSES = ["APPROVED", "PENDING"] as const;

/**
 * Status for a seller post that is created, restored or edited. A live package
 * that includes posting and marketplace visibility for the track publishes it
 * straight to that marketplace; anything else waits for admin review. Admins
 * can still reject or archive a published post.
 */
export function sellerPostStatus(access: {
  hasActiveSubscription: boolean;
  canPostProducts: boolean;
  hasMarketplaceVisibility: boolean;
}): "APPROVED" | "PENDING" {
  return access.hasActiveSubscription && access.canPostProducts && access.hasMarketplaceVisibility
    ? "APPROVED"
    : "PENDING";
}

// -------------------- Open Consumer Marketplace (Jiji-style) --------------------

export interface MarketplaceCategoryDef {
  id: string;
  name: string;
  iconName: string;
  subcategories: readonly string[];
}

export const MARKETPLACE_CATEGORIES: readonly MarketplaceCategoryDef[] = [
  {
    id: "vehicles",
    name: "Vehicles",
    iconName: "Car",
    subcategories: [
      "Cars & SUVs",
      "Motorcycles & Scooters",
      "Trucks & Trailers",
      "Vehicle Parts & Accessories",
      "Buses & Microbuses",
      "Heavy Machinery & Tractors",
      "Watercraft & Boats",
    ],
  },
  {
    id: "property",
    name: "Property & Real Estate",
    iconName: "Building2",
    subcategories: [
      "Houses & Apartments for Rent",
      "Houses & Apartments for Sale",
      "Commercial Property for Rent",
      "Commercial Property for Sale",
      "Land & Plots for Sale",
      "Short Let & Vacation Rentals",
    ],
  },
  {
    id: "phones-tablets",
    name: "Phones & Tablets",
    iconName: "Smartphone",
    subcategories: [
      "Smartphones",
      "Tablets & iPads",
      "Smart Watches & Bands",
      "Accessories & Chargers",
      "Phone Repair & Parts",
    ],
  },
  {
    id: "electronics",
    name: "Electronics & Appliances",
    iconName: "Tv",
    subcategories: [
      "Laptops & Computers",
      "TV & Audio Systems",
      "Cameras & Photography",
      "Video Game Consoles & Games",
      "Kitchen & Home Appliances",
      "Generators & Power Solutions",
      "Networking & Security Cameras",
    ],
  },
  {
    id: "home-furniture",
    name: "Home, Furniture & Living",
    iconName: "Sofa",
    subcategories: [
      "Living Room Furniture",
      "Bedroom Furniture",
      "Office Furniture",
      "Home Decor & Rugs",
      "Kitchenware & Cookware",
      "Bedding & Curtains",
      "Garden & Outdoor Supplies",
    ],
  },
  {
    id: "fashion",
    name: "Fashion & Clothing",
    iconName: "Shirt",
    subcategories: [
      "Women's Clothing",
      "Men's Clothing",
      "Shoes & Footwear",
      "Bags & Luggage",
      "Traditional Ethiopian Clothing (Habesha Kemis)",
      "Watches & Jewelry",
      "Accessories & Sunglasses",
    ],
  },
  {
    id: "beauty-personal-care",
    name: "Beauty & Personal Care",
    iconName: "Sparkles",
    subcategories: [
      "Skincare & Body Care",
      "Hair Care & Extensions",
      "Fragrances & Perfumes",
      "Makeup & Cosmetics",
      "Personal Grooming Tools",
    ],
  },
  {
    id: "agriculture-food",
    name: "Agriculture & Food",
    iconName: "Sprout",
    subcategories: [
      "Ethiopian Coffee & Spices",
      "Grains, Cereals & Pulses",
      "Fresh Fruits & Vegetables",
      "Farming Tools & Machinery",
      "Seeds, Seedlings & Fertilizers",
      "Livestock & Poultry",
      "Processed Foods & Honey",
    ],
  },
  {
    id: "commercial-tools",
    name: "Commercial Equipment & Tools",
    iconName: "Settings",
    subcategories: [
      "Manufacturing & Processing Equipment",
      "Restaurant & Catering Equipment",
      "Construction Tools & Hardware",
      "Printing & Packaging Machinery",
      "Store Fixtures & Shelving",
    ],
  },
  {
    id: "services",
    name: "Services",
    iconName: "Briefcase",
    subcategories: [
      "Building & Construction Services",
      "Automotive Repair & Services",
      "Cleaning & Pest Control",
      "Transport & Logistics / Freight",
      "IT, Web & Graphic Design",
      "Event Planning & Catering",
      "Legal, Financial & Consulting",
    ],
  },
  {
    id: "jobs",
    name: "Jobs & CVs",
    iconName: "GraduationCap",
    subcategories: [
      "Job Vacancies",
      "Seeking Work - CVs & Resumes",
      "Internships & Apprenticeships",
      "Part-time & Freelance Work",
    ],
  },
  {
    id: "babies-kids",
    name: "Babies & Kids",
    iconName: "Baby",
    subcategories: [
      "Baby & Children's Clothing",
      "Baby Gear, Strollers & Car Seats",
      "Toys & Video Games for Kids",
      "Children's Furniture & Cribs",
      "School Supplies & Backpacks",
    ],
  },
  {
    id: "sports-leisure",
    name: "Sports, Leisure & Outdoors",
    iconName: "Dumbbell",
    subcategories: [
      "Gym & Fitness Equipment",
      "Football & Sports Gear",
      "Bicycles & Cycling Gear",
      "Camping & Outdoor Gear",
      "Musical Instruments",
      "Books & Educational Materials",
    ],
  },
  {
    id: "animals-pets",
    name: "Animals & Pets",
    iconName: "Package",
    subcategories: [
      "Dogs & Puppies",
      "Birds & Parrots",
      "Pet Food & Supplies",
      "Other Animals & Accessories",
    ],
  },
] as const;

export const ETHIOPIA_REGIONS = [
  {
    name: "Addis Ababa",
    districts: [
      "Bole",
      "Kirkos",
      "Yeka",
      "Nifas Silk-Lafto",
      "Lideta",
      "Arada",
      "Gullele",
      "Addis Ketema",
      "Kolfe Keranio",
      "Akaki Kality",
      "Lemi Kura",
      "Mercato",
      "Sarbet",
      "Piassa",
      "CMC",
      "Gerji",
      "Megenagna",
      "Ayat",
      "Kazanchis",
      "Gotera",
    ],
  },
  {
    name: "Oromia",
    districts: ["Adama (Nazret)", "Bishoftu (Debre Zeyit)", "Jimma", "Shashemene", "Ambo", "Nekemte", "Asella", "Sebeta", "Burayu", "Dukem"],
  },
  {
    name: "Amhara",
    districts: ["Bahir Dar", "Gondar", "Dessie", "Debre Birhan", "Kombolcha", "Debre Markos", "Woldiya"],
  },
  {
    name: "Sidama",
    districts: ["Hawassa", "Yirgalem", "Aleta Wendo"],
  },
  {
    name: "Dire Dawa",
    districts: ["Dire Dawa City", "Gurgura", "Sabian", "Kezira"],
  },
  {
    name: "Tigray",
    districts: ["Mekelle", "Adigrat", "Shire", "Axum", "Alamata"],
  },
  {
    name: "Somali",
    districts: ["Jigjiga", "Degehabur", "Gode", "Kebri Dahar"],
  },
  {
    name: "Central Ethiopia",
    districts: ["Hosaena", "Butajira", "Worabe"],
  },
  {
    name: "South Ethiopia",
    districts: ["Wolaita Sodo", "Arba Minch", "Dilla", "Sawla"],
  },
  {
    name: "Harari",
    districts: ["Harar City", "Amir Nur", "Shenkor"],
  },
  {
    name: "Afar",
    districts: ["Semera", "Awash", "Asaita"],
  },
  {
    name: "Benishangul-Gumuz",
    districts: ["Assosa", "Bambasi"],
  },
  {
    name: "Gambela",
    districts: ["Gambela City", "Itang"],
  },
] as const;

export const CLASSIFIED_CONDITIONS = [
  "Brand New",
  "Like New",
  "Used (Good)",
  "Used (Fair)",
  "Refurbished",
  "For Parts / Not Working",
] as const;
