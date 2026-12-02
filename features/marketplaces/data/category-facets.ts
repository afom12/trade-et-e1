export interface FacetOption {
  id: string;
  label: string;
}

export interface CategoryFacetGroup {
  id: string;
  name: string;
  options: string[];
}

export interface SubcategoryConfig {
  id: string;
  label: string;
  facets: CategoryFacetGroup[];
}

export interface CategoryFacetConfig {
  categoryId: string;
  pricePresets: { label: string; min?: number; max?: number }[];
  subcategories: SubcategoryConfig[];
  commonFacets?: CategoryFacetGroup[];
}

export const CATEGORY_FACETS_CONFIG: Record<string, CategoryFacetConfig> = {
  Vehicles: {
    categoryId: "Vehicles",
    pricePresets: [
      { label: "< 500k ETB", max: 500000 },
      { label: "500k - 1.5M ETB", min: 500000, max: 1500000 },
      { label: "1.5M - 3M ETB", min: 1500000, max: 3000000 },
      { label: "3M - 6M ETB", min: 3000000, max: 6000000 },
      { label: "> 6M ETB", min: 6000000 },
    ],
    subcategories: [
      {
        id: "Cars & SUVs",
        label: "Cars & SUVs",
        facets: [
          {
            id: "make",
            name: "Make / Brand",
            options: ["Toyota", "Hyundai", "Suzuki", "Mercedes-Benz", "Isuzu", "Kia", "Nissan", "Volkswagen", "Ford", "BYD"],
          },
          {
            id: "transmission",
            name: "Transmission",
            options: ["Automatic", "Manual"],
          },
          {
            id: "fuel",
            name: "Fuel Type",
            options: ["Petrol", "Diesel", "Hybrid", "Electric"],
          },
          {
            id: "body",
            name: "Body Type",
            options: ["Sedan", "SUV", "Hatchback", "Pickup", "Crossover"],
          },
        ],
      },
      {
        id: "Motorcycles & Scooters",
        label: "Motorcycles & Scooters",
        facets: [
          {
            id: "make",
            name: "Brand",
            options: ["Bajaj", "TVS", "Yamaha", "Honda", "Lifan", "Haojue"],
          },
        ],
      },
      {
        id: "Trucks & Commercial",
        label: "Trucks & Commercial",
        facets: [
          {
            id: "make",
            name: "Make",
            options: ["Isuzu", "Sinotruk (Howo)", "Mitsubishi Fuso", "Iveco", "FAW"],
          },
        ],
      },
      {
        id: "Auto Parts & Tires",
        label: "Auto Parts & Tires",
        facets: [
          {
            id: "partType",
            name: "Part Category",
            options: ["Tires & Rims", "Engine Parts", "Brakes & Suspension", "Batteries", "Body & Lights"],
          },
        ],
      },
    ],
    commonFacets: [
      {
        id: "make",
        name: "Popular Make",
        options: ["Toyota", "Hyundai", "Suzuki", "Isuzu", "Mercedes-Benz", "BYD"],
      },
      {
        id: "transmission",
        name: "Transmission",
        options: ["Automatic", "Manual"],
      },
    ],
  },

  Electronics: {
    categoryId: "Electronics",
    pricePresets: [
      { label: "< 10k ETB", max: 10000 },
      { label: "10k - 25k ETB", min: 10000, max: 25000 },
      { label: "25k - 60k ETB", min: 25000, max: 60000 },
      { label: "60k - 120k ETB", min: 60000, max: 120000 },
      { label: "> 120k ETB", min: 120000 },
    ],
    subcategories: [
      {
        id: "Laptops & Computers",
        label: "Laptops & Computers",
        facets: [
          {
            id: "brand",
            name: "Brand",
            options: ["Apple", "Dell", "HP", "Lenovo", "Asus", "Acer", "MSI"],
          },
          {
            id: "ram",
            name: "RAM",
            options: ["8GB", "16GB", "32GB", "64GB"],
          },
          {
            id: "storage",
            name: "Storage (SSD/HDD)",
            options: ["256GB SSD", "512GB SSD", "1TB SSD", "2TB SSD"],
          },
          {
            id: "screen",
            name: "Screen Size",
            options: ["13 inch", "14 inch", "15.6 inch", "16 inch", "17 inch"],
          },
          {
            id: "processor",
            name: "Processor",
            options: ["Core i5", "Core i7", "Core i9", "Apple M1", "Apple M2", "Apple M3", "Ryzen 5", "Ryzen 7"],
          },
        ],
      },
      {
        id: "Smartphones & Tablets",
        label: "Smartphones & Tablets",
        facets: [
          {
            id: "brand",
            name: "Brand",
            options: ["Apple (iPhone)", "Samsung", "Xiaomi", "Tecno", "Infinix", "Google Pixel", "Huawei"],
          },
          {
            id: "storage",
            name: "Storage Capacity",
            options: ["64GB", "128GB", "256GB", "512GB", "1TB"],
          },
          {
            id: "ram",
            name: "RAM",
            options: ["4GB", "6GB", "8GB", "12GB"],
          },
        ],
      },
      {
        id: "TVs & Audio",
        label: "TVs & Sound Systems",
        facets: [
          {
            id: "brand",
            name: "Brand",
            options: ["Samsung", "LG", "Sony", "Hisense", "TCL", "JBL"],
          },
          {
            id: "screen",
            name: "Screen Size",
            options: ["32 inch", "43 inch", "50 inch", "55 inch", "65 inch", "75 inch+"],
          },
        ],
      },
      {
        id: "Accessories & Smart Gadgets",
        label: "Accessories & Smart Gadgets",
        facets: [
          {
            id: "type",
            name: "Item Type",
            options: ["Smartwatch", "Wireless Earbuds", "Power Bank", "Chargers & Cables", "Cases & Covers"],
          },
        ],
      },
    ],
    commonFacets: [
      {
        id: "brand",
        name: "Top Brands",
        options: ["Apple", "Samsung", "Dell", "HP", "Lenovo", "Xiaomi", "Tecno", "Sony"],
      },
      {
        id: "storage",
        name: "Storage",
        options: ["128GB", "256GB", "512GB", "1TB"],
      },
    ],
  },

  "Real Estate": {
    categoryId: "Real Estate",
    pricePresets: [
      { label: "< 25k ETB/mo", max: 25000 },
      { label: "25k - 60k ETB/mo", min: 25000, max: 60000 },
      { label: "60k - 150k ETB/mo", min: 60000, max: 150000 },
      { label: "2M - 6M ETB (Buy)", min: 2000000, max: 6000000 },
      { label: "> 6M ETB (Buy)", min: 6000000 },
    ],
    subcategories: [
      {
        id: "Apartments for Rent",
        label: "Apartments for Rent",
        facets: [
          {
            id: "bedrooms",
            name: "Bedrooms",
            options: ["Studio", "1 Bedroom", "2 Bedrooms", "3 Bedrooms", "4+ Bedrooms"],
          },
          {
            id: "furnishing",
            name: "Furnishing",
            options: ["Furnished", "Semi-Furnished", "Unfurnished"],
          },
        ],
      },
      {
        id: "Houses & Villas for Sale",
        label: "Houses & Villas for Sale",
        facets: [
          {
            id: "bedrooms",
            name: "Bedrooms",
            options: ["2 Bedrooms", "3 Bedrooms", "4 Bedrooms", "5+ Bedrooms"],
          },
        ],
      },
      {
        id: "Commercial & Office Space",
        label: "Commercial & Office Space",
        facets: [
          {
            id: "propertyType",
            name: "Property Type",
            options: ["Office Space", "Shop / Retail", "Warehouse / Storage", "Building"],
          },
        ],
      },
      {
        id: "Land & Plots",
        label: "Land & Plots",
        facets: [
          {
            id: "landUse",
            name: "Zoning / Use",
            options: ["Residential", "Commercial", "Industrial", "Agricultural"],
          },
        ],
      },
    ],
    commonFacets: [
      {
        id: "bedrooms",
        name: "Bedrooms",
        options: ["1 Bedroom", "2 Bedrooms", "3 Bedrooms", "4+ Bedrooms"],
      },
      {
        id: "furnishing",
        name: "Furnishing",
        options: ["Furnished", "Unfurnished"],
      },
    ],
  },

  "Fashion & Apparel": {
    categoryId: "Fashion & Apparel",
    pricePresets: [
      { label: "< 1,500 ETB", max: 1500 },
      { label: "1,500 - 4,000 ETB", min: 1500, max: 4000 },
      { label: "4,000 - 10,000 ETB", min: 4000, max: 10000 },
      { label: "> 10,000 ETB", min: 10000 },
    ],
    subcategories: [
      {
        id: "Men's Clothing & Shoes",
        label: "Men's Clothing & Shoes",
        facets: [
          {
            id: "size",
            name: "Size",
            options: ["S", "M", "L", "XL", "XXL", "Shoes 40", "Shoes 41", "Shoes 42", "Shoes 43", "Shoes 44"],
          },
          {
            id: "type",
            name: "Type",
            options: ["Suits & Blazers", "Shirts", "Shoes & Sneakers", "Jackets", "Jeans"],
          },
        ],
      },
      {
        id: "Women's Clothing & Shoes",
        label: "Women's Clothing & Shoes",
        facets: [
          {
            id: "size",
            name: "Size",
            options: ["XS", "S", "M", "L", "XL", "Shoes 37", "Shoes 38", "Shoes 39", "Shoes 40"],
          },
          {
            id: "type",
            name: "Type",
            options: ["Dresses", "Traditional Ethiopian Habesha Kemis", "Handbags", "Shoes & Heels"],
          },
        ],
      },
      {
        id: "Watches & Jewelry",
        label: "Watches & Jewelry",
        facets: [
          {
            id: "type",
            name: "Category",
            options: ["Men's Watches", "Women's Watches", "Gold & Silver", "Rings & Necklaces"],
          },
        ],
      },
    ],
    commonFacets: [
      {
        id: "gender",
        name: "Target Audience",
        options: ["Men", "Women", "Unisex", "Kids"],
      },
    ],
  },

  "Furniture & Decor": {
    categoryId: "Furniture & Decor",
    pricePresets: [
      { label: "< 5,000 ETB", max: 5000 },
      { label: "5,000 - 20,000 ETB", min: 5000, max: 20000 },
      { label: "20,000 - 60,000 ETB", min: 20000, max: 60000 },
      { label: "> 60,000 ETB", min: 60000 },
    ],
    subcategories: [
      {
        id: "Living Room Furniture",
        label: "Living Room Furniture",
        facets: [
          {
            id: "item",
            name: "Type",
            options: ["Sofa Sets & Couches", "Coffee Tables", "TV Stands", "Recliners"],
          },
        ],
      },
      {
        id: "Bedroom Furniture",
        label: "Bedroom Furniture",
        facets: [
          {
            id: "item",
            name: "Type",
            options: ["Beds & Frames", "Mattresses", "Wardrobes & Closets", "Dressing Tables"],
          },
        ],
      },
      {
        id: "Office Furniture",
        label: "Office Furniture",
        facets: [
          {
            id: "item",
            name: "Type",
            options: ["Ergonomic Chairs", "Office Desks", "Conference Tables", "Filing Cabinets"],
          },
        ],
      },
    ],
    commonFacets: [
      {
        id: "material",
        name: "Material",
        options: ["Wood", "Leather", "Fabric", "Metal / Glass"],
      },
    ],
  },

  "Agriculture & Food": {
    categoryId: "Agriculture & Food",
    pricePresets: [
      { label: "< 2,000 ETB", max: 2000 },
      { label: "2,000 - 10,000 ETB", min: 2000, max: 10000 },
      { label: "10,000 - 50,000 ETB", min: 10000, max: 50000 },
      { label: "> 50,000 ETB", min: 50000 },
    ],
    subcategories: [
      {
        id: "Grains & Pulses",
        label: "Grains, Teff & Pulses",
        facets: [
          {
            id: "type",
            name: "Product",
            options: ["Teff (Magna / White / Brown)", "Wheat", "Barley", "Maize / Corn", "Chickpeas", "Lentils"],
          },
        ],
      },
      {
        id: "Coffee & Spices",
        label: "Coffee & Spices",
        facets: [
          {
            id: "type",
            name: "Item",
            options: ["Sidama Coffee", "Yirgacheffe Coffee", "Harrar Coffee", "Ginger", "Turmeric", "Cardamom (Korerima)"],
          },
        ],
      },
      {
        id: "Farming Tools & Equipment",
        label: "Farming Tools & Equipment",
        facets: [
          {
            id: "type",
            name: "Tool Type",
            options: ["Tractors", "Water Pumps", "Irrigation Pipes", "Threshers", "Sprayers"],
          },
        ],
      },
    ],
    commonFacets: [
      {
        id: "packaging",
        name: "Sale Unit",
        options: ["Per Quintal (100kg)", "Per KG", "Wholesale Bulk", "Retail"],
      },
    ],
  },

  "Home Appliances": {
    categoryId: "Home Appliances",
    pricePresets: [
      { label: "< 8,000 ETB", max: 8000 },
      { label: "8,000 - 25,000 ETB", min: 8000, max: 25000 },
      { label: "25,000 - 65,000 ETB", min: 25000, max: 65000 },
      { label: "> 65,000 ETB", min: 65000 },
    ],
    subcategories: [
      {
        id: "Kitchen Appliances",
        label: "Kitchen Appliances",
        facets: [
          {
            id: "type",
            name: "Appliance",
            options: ["Refrigerators", "Stoves & Ovens", "Microwaves", "Blenders & Juicers", "Mitad (Injera Maker)"],
          },
          {
            id: "brand",
            name: "Brand",
            options: ["LG", "Samsung", "Beko", "Westpoint", "Philips", "Hisense"],
          },
        ],
      },
      {
        id: "Laundry & Cleaning",
        label: "Laundry & Cleaning",
        facets: [
          {
            id: "type",
            name: "Appliance",
            options: ["Washing Machines", "Vacuum Cleaners", "Steam Irons"],
          },
        ],
      },
    ],
  },
};

/** Get facet config for a category (with safe fallback and alias/compound match) */
export function getCategoryFacetConfig(categoryId: string): CategoryFacetConfig {
  if (CATEGORY_FACETS_CONFIG[categoryId]) {
    return CATEGORY_FACETS_CONFIG[categoryId];
  }

  const normalized = (categoryId || "").toLowerCase().trim();
  for (const [key, cfg] of Object.entries(CATEGORY_FACETS_CONFIG)) {
    const k = key.toLowerCase();
    if (k === normalized || normalized.startsWith(k) || k.startsWith(normalized) || normalized.includes(k) || k.includes(normalized)) {
      return cfg;
    }
  }

  // Universal fallback for categories without specific override
  return {
    categoryId,
    pricePresets: [
      { label: "< 2,500 ETB", max: 2500 },
      { label: "2,500 - 10,000 ETB", min: 2500, max: 10000 },
      { label: "10,000 - 50,000 ETB", min: 10000, max: 50000 },
      { label: "> 50,000 ETB", min: 50000 },
    ],
    subcategories: [],
  };
}
