import { PrismaClient } from "../app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(process.cwd(), ".env"), override: true });

const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DIRECT_URL or DATABASE_URL is required.");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

interface SeedWholesaleProduct {
  title: string;
  subtitle: string;
  description: string;
  category: string;
  subcategory: string;
  price: string;
  priceAmount: number;
  moq: string;
  unit: string;
  city: string;
  district: string;
  region: string;
  condition: string;
  image: string;
  contact: string;
  email: string;
  sellerCompany: string;
  isVerified: boolean;
}

const SEED_LOCAL_B2B_PRODUCTS: SeedWholesaleProduct[] = [
  // 1. Agriculture & Food
  {
    title: "Premium Grade-1 Yirgacheffe Washed Coffee Beans",
    subtitle: "Specialty green coffee beans in 60kg jute bags for roasters & commercial buyers",
    description: "Export & domestic wholesale grade green coffee beans directly from Yirgacheffe cooperatives. Moisture content 10.5-11.5%, zero primary defects, screen size 14+. Packed in GrainPro hermetic liner inside standard 60kg jute bags.",
    category: "Agriculture & Food",
    subcategory: "Coffee",
    price: "ETB 28,500 / 60kg Bag",
    priceAmount: 28500,
    moq: "10 Bags (600 kg)",
    unit: "BAG",
    city: "Addis Ababa",
    district: "Kality Industrial Zone",
    region: "Addis Ababa",
    condition: "Current Harvest",
    image: "https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=800&auto=format&fit=crop&q=80",
    contact: "+251911234567",
    email: "wholesale@ethiopiancoffeecoop.et",
    sellerCompany: "Oromia Highland Coffee Union",
    isVerified: true,
  },
  {
    title: "Grade-A Pure White Teff (Magna) Commercial Sacks",
    subtitle: "Cleaned and stone-free bulk white teff grain for flour mills & commercial injera makers",
    description: "Top-tier Ethiopian Magna white teff harvested from East Shewa (Ada'a/Debre Zeyit). Machine-cleaned, 99.5% purity, zero pebbles, packaged in reinforced 100kg woven polypropylene sacks with moisture barrier.",
    category: "Agriculture & Food",
    subcategory: "Cereals & Grains",
    price: "ETB 14,200 / Quintal",
    priceAmount: 14200,
    moq: "20 Quintals (2 MT)",
    unit: "QUINTAL",
    city: "Bishoftu",
    district: "Bishoftu Commercial Grain Hub",
    region: "Oromia",
    condition: "Fresh Crop",
    image: "https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=800&auto=format&fit=crop&q=80",
    contact: "+251912345678",
    email: "grainsupply@bishoftuagro.com",
    sellerCompany: "Ada'a Commercial Farmers Union",
    isVerified: true,
  },
  {
    title: "Highland Pure Raw Honey (Bulk 25kg Food-Grade Drums)",
    subtitle: "100% natural unfiltered Ethiopian white honey for food processors and retailers",
    description: "Multi-floral white highland raw honey harvested from sustainable beekeeping cooperatives in Tigray and Amhara highlands. Laboratory-tested purity, HMF < 15 mg/kg, zero artificial additives. Packaged in certified food-grade 25kg drums.",
    category: "Agriculture & Food",
    subcategory: "Honey & Natural Sweeteners",
    price: "ETB 19,500 / 25kg Drum",
    priceAmount: 19500,
    moq: "5 Drums (125 kg)",
    unit: "DRUM",
    city: "Addis Ababa",
    district: "Mercato Food Wholesale",
    region: "Addis Ababa",
    condition: "Pure Natural",
    image: "https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=800&auto=format&fit=crop&q=80",
    contact: "+251913456789",
    email: "orders@ethiohoneytrade.et",
    sellerCompany: "Highland Apiculture Producers Group",
    isVerified: true,
  },

  // 2. Construction & Building
  {
    title: "Derba OPC 42.5R Ordinary Portland Cement (50kg Bags)",
    subtitle: "Factory-direct commercial construction cement for contractors and building sites",
    description: "High early strength 42.5R Portland cement meeting Ethiopian standard ES 1177-1. Ideal for high-rise structural foundations, precast beams, and high-performance infrastructure. Palletized and shrink-wrapped for direct site dispatch.",
    category: "Construction & Building",
    subcategory: "Cement & Aggregates",
    price: "ETB 1,180 / Bag",
    priceAmount: 1180,
    moq: "200 Bags (10 MT)",
    unit: "BAG",
    city: "Addis Ababa",
    district: "Akaki Kality Sub-City",
    region: "Addis Ababa",
    condition: "Fresh Factory Batch",
    image: "https://images.unsplash.com/photo-1589939705384-5185137a7f0f?w=800&auto=format&fit=crop&q=80",
    contact: "+251911889900",
    email: "sales@derbacement-supply.et",
    sellerCompany: "Derba Direct Building Supplies",
    isVerified: true,
  },
  {
    title: "High-Yield Deformed Steel Rebar Grade 60 (12mm - 25mm)",
    subtitle: "Certified thermo-mechanically treated (TMT) rebar for commercial construction projects",
    description: "Certified Grade 60 deformed rebar manufactured in Ethiopian steel rolling mills according to ASTM A615 / ES EN 10080. Available in standard 12m lengths across 12mm, 16mm, 20mm, and 25mm diameters. Test mill certificate provided with every consignment.",
    category: "Construction & Building",
    subcategory: "Steel & Metals",
    price: "ETB 145,000 / Metric Ton",
    priceAmount: 145000,
    moq: "5 Metric Tons",
    unit: "TON",
    city: "Adama",
    district: "Adama Industrial Zone",
    region: "Oromia",
    condition: "Mill Certified",
    image: "https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=800&auto=format&fit=crop&q=80",
    contact: "+251911776655",
    email: "procure@adamasteelcorp.et",
    sellerCompany: "Adama Steel Rolling Mills",
    isVerified: true,
  },

  // 3. Machinery & Equipment
  {
    title: "Heavy-Duty Diesel Agricultural Water Irrigation Pump (6.5 HP)",
    subtitle: "3-Inch high-discharge diesel irrigation pump for commercial vegetable farms & orchards",
    description: "High-performance self-priming 3-inch centrifugal pump powered by a reliable 6.5HP 4-stroke air-cooled diesel engine. Max head 28m, max flow rate 60 m³/h, electric and recoil start. Complete with intake foot valve, quick-connect aluminum couplings, and toolkit.",
    category: "Machinery & Equipment",
    subcategory: "Irrigation & Pumps",
    price: "ETB 42,000 / Unit",
    priceAmount: 42000,
    moq: "2 Units",
    unit: "UNIT",
    city: "Addis Ababa",
    district: "Mercato Machinery Zone",
    region: "Addis Ababa",
    condition: "Brand New with Warranty",
    image: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=800&auto=format&fit=crop&q=80",
    contact: "+251912998877",
    email: "agrimachines@ethiotools.com",
    sellerCompany: "Nile Commercial Machinery & Tools",
    isVerified: true,
  },
  {
    title: "Commercial Grain & Teff Flour Milling Machine (15KW Electric)",
    subtitle: "High-yield commercial plate mill for retail grain stores and commercial bakeries",
    description: "Industrial 15KW three-phase electric flour grinding mill designed for continuous operation. Capable of fine milling teff, wheat, maize, and barley with output capacity of 450-600 kg/hr. Heavy cast-iron body with precision manganese steel grinding plates.",
    category: "Machinery & Equipment",
    subcategory: "Food Processing Equipment",
    price: "ETB 185,000 / Unit",
    priceAmount: 185000,
    moq: "1 Unit",
    unit: "UNIT",
    city: "Addis Ababa",
    district: "Kality Industrial Zone",
    region: "Addis Ababa",
    condition: "Brand New Factory Grade",
    image: "https://images.unsplash.com/photo-1581092335397-9583fe92d232?w=800&auto=format&fit=crop&q=80",
    contact: "+251911443322",
    email: "sales@kalityequipment.et",
    sellerCompany: "Ethio-Agro Industrial Machinery",
    isVerified: true,
  },

  // 4. Textile & Apparel
  {
    title: "100% Ethiopian Combed Ring-Spun Cotton Yarn (Ne 30/1 Cones)",
    subtitle: "Factory-grade yarn cones for garment manufacturers and circular knitting mills",
    description: "Spun from 100% hand-picked Ethiopian upland cotton. Count Ne 30/1, CSP 2800+, low elongation and minimal hairiness. Waxed and wound on 1.89kg paper cones, packaged in 24-cone export-grade corrugated shipping cartons.",
    category: "Textile & Apparel",
    subcategory: "Yarns & Raw Fabrics",
    price: "ETB 450 / Kg",
    priceAmount: 450,
    moq: "500 Kg",
    unit: "KG",
    city: "Hawassa",
    district: "Hawassa Industrial Park",
    region: "Sidama",
    condition: "Grade-A Mill Output",
    image: "https://images.unsplash.com/photo-1606744824163-985d376605aa?w=800&auto=format&fit=crop&q=80",
    contact: "+251916123456",
    email: "yarnsales@hawassatextile.et",
    sellerCompany: "Hawassa Textile & Garment Mills",
    isVerified: true,
  },
  {
    title: "Heavy Duty Commercial Safety Workwear Coveralls (Wholesale)",
    subtitle: "Durable 100% cotton drill industrial protective overalls with 3M reflective tape",
    description: "Designed for construction crews, automotive workshops, and factory technicians. 260 GSM heavy cotton twill, double-stitched stress points, two-way brass zipper, 6 utility pockets, and high-visibility reflective bands on chest, back, and legs.",
    category: "Textile & Apparel",
    subcategory: "Industrial Workwear",
    price: "ETB 1,450 / Piece",
    priceAmount: 1450,
    moq: "50 Pieces",
    unit: "PIECE",
    city: "Addis Ababa",
    district: "Bole Bulbula Industrial Zone",
    region: "Addis Ababa",
    condition: "Brand New in Polybags",
    image: "https://images.unsplash.com/photo-1578932750294-f5075e85f44a?w=800&auto=format&fit=crop&q=80",
    contact: "+251911554433",
    email: "workwear@safetrade-et.com",
    sellerCompany: "ShieldWork Protective Apparel",
    isVerified: true,
  },

  // 5. Chemicals & Materials
  {
    title: "Industrial Grade Caustic Soda Flakes 99% (NaOH Bulk Bags)",
    subtitle: "High purity sodium hydroxide flakes for soap manufacturing, textile & water treatment",
    description: "Pure white deliquescent caustic soda flakes with minimum 99% NaOH purity. Low iron (< 15 ppm) and carbonate content. Packaged in triple-layer moisture-proof 25kg woven polypropylene bags with inner polyethylene heat-sealed liner.",
    category: "Chemicals & Materials",
    subcategory: "Industrial Chemicals",
    price: "ETB 2,350 / 25kg Bag",
    priceAmount: 2350,
    moq: "40 Bags (1 MT)",
    unit: "BAG",
    city: "Addis Ababa",
    district: "Kality Chemical Depot",
    region: "Addis Ababa",
    condition: "High Purity Chemical Grade",
    image: "https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?w=800&auto=format&fit=crop&q=80",
    contact: "+251911667788",
    email: "chemicals@kalityrawchem.et",
    sellerCompany: "Ethio-Chem Industrial Supplies",
    isVerified: true,
  },
  {
    title: "Virgin HDPE Plastic Granules (Blow Molding Grade 5502)",
    subtitle: "High density polyethylene resin pellets for plastic bottle and container manufacturers",
    description: "Standard blow molding grade virgin HDPE resin (MFI: 0.35 g/10 min, Density: 0.954 g/cm³). Excellent environmental stress crack resistance (ESCR) and rigidity. Suitable for manufacturing dairy bottles, chemical jerry cans, and household containers.",
    category: "Chemicals & Materials",
    subcategory: "Plastics & Polymers",
    price: "ETB 115,000 / Metric Ton",
    priceAmount: 115000,
    moq: "2 Metric Tons",
    unit: "TON",
    city: "Addis Ababa",
    district: "Gelan Industrial Area",
    region: "Oromia",
    condition: "Virgin Prime Pellets",
    image: "https://images.unsplash.com/photo-1563170351-be82bc888aa4?w=800&auto=format&fit=crop&q=80",
    contact: "+251912556677",
    email: "polymers@gelanplastics.com",
    sellerCompany: "Gelan Polymer Distribution",
    isVerified: true,
  },

  // 6. Packaging & Printing
  {
    title: "5-Ply Heavy-Duty Corrugated Carton Shipping Boxes",
    subtitle: "Custom printed Kraft fluted master carton boxes for agricultural export and FMCG",
    description: "Heavy-duty double-wall (5-ply, BC flute) corrugated shipping boxes built to endure transport across Ethiopian roads and international freight. Edge crush test (ECT) rating 48 lbs/in, burst test 275 psi. Available with flexographic custom branding.",
    category: "Packaging & Printing",
    subcategory: "Carton Packaging",
    price: "ETB 85 / Box",
    priceAmount: 85,
    moq: "500 Boxes",
    unit: "BOX",
    city: "Addis Ababa",
    district: "Bole Lemi Industrial Park",
    region: "Addis Ababa",
    condition: "Custom Manufactured",
    image: "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=800&auto=format&fit=crop&q=80",
    contact: "+251911332211",
    email: "packaging@boxprint-et.com",
    sellerCompany: "Lemi Corrugated Packaging PLC",
    isVerified: true,
  },
  {
    title: "Heavy Woven Polypropylene (PP) Grain Sacks (50kg & 100kg)",
    subtitle: "UV-stabilized anti-slip woven bags for grains, flour, sugar, and animal feed",
    description: "High-tensile virgin polypropylene woven sacks with hemmed mouth and single-fold double-stitched bottom. UV-treated for 6-month outdoor sun resistance. Breathable weave prevents grain mold during storage. Custom multicolor flexo printing available.",
    category: "Packaging & Printing",
    subcategory: "Bags & Sacks",
    price: "ETB 38 / Sack",
    priceAmount: 38,
    moq: "1,000 Sacks",
    unit: "PIECE",
    city: "Adama",
    district: "Adama Bag Factory Zone",
    region: "Oromia",
    condition: "Factory Direct Bundle",
    image: "https://images.unsplash.com/photo-1530587191325-3db32d826c18?w=800&auto=format&fit=crop&q=80",
    contact: "+251912223344",
    email: "orders@adamapacks.et",
    sellerCompany: "Adama Synthetic Bag Industry",
    isVerified: true,
  },

  // 7. Automotive & Transport
  {
    title: "Heavy Duty Commercial Truck Radial Tires 12.00R20 (All-Steel)",
    subtitle: "Rugged cross-country highway and off-road truck tires for Sino, Isuzu, & Volvo trucks",
    description: "All-steel commercial radial truck tires engineered for Ethiopian mountainous terrain and gravel roads. 18-ply rating (18PR), deep 22mm tread depth with stone-ejector grooves. Superior heat dissipation and casing retreadability.",
    category: "Automotive & Transport",
    subcategory: "Commercial Tires",
    price: "ETB 24,500 / Tire",
    priceAmount: 24500,
    moq: "6 Tires",
    unit: "PIECE",
    city: "Addis Ababa",
    district: "Kality Transport Corridor",
    region: "Addis Ababa",
    condition: "Brand New 2026 Batch",
    image: "https://images.unsplash.com/photo-1578844251758-2f71da64c96f?w=800&auto=format&fit=crop&q=80",
    contact: "+251911778899",
    email: "tires@horizon-distributors.et",
    sellerCompany: "Horizon Commercial Fleet Spares",
    isVerified: true,
  },
  {
    title: "Heavy Duty Fleet Diesel Engine Oil 15W-40 CI-4 (208L Steel Drum)",
    subtitle: "High performance multi-grade lubricant for heavy commercial trucks & machinery",
    description: "Premium mineral-based heavy-duty diesel engine oil meeting API CI-4/SL and ACEA E7 specifications. Formulated with advanced soot-dispersing detergents to protect turbocharged engines operating under high thermal stress and sulfur fuels.",
    category: "Automotive & Transport",
    subcategory: "Lubricants & Fluids",
    price: "ETB 68,000 / Drum",
    priceAmount: 68000,
    moq: "2 Drums (416 Liters)",
    unit: "DRUM",
    city: "Addis Ababa",
    district: "Mercato Auto Parts Market",
    region: "Addis Ababa",
    condition: "Sealed Factory Steel Drum",
    image: "https://images.unsplash.com/photo-1486006920555-c77dce18193b?w=800&auto=format&fit=crop&q=80",
    contact: "+251913334455",
    email: "lubricants@totalenergies-agent.et",
    sellerCompany: "Nile Fleet Lubricants Supply",
    isVerified: true,
  },

  // 8. Electronics & Technology
  {
    title: "550W Tier-1 Monocrystalline Commercial Solar Panels",
    subtitle: "High efficiency half-cut cell solar PV modules for commercial farms and businesses",
    description: "Tier-1 certified 550W monocrystalline PERC solar panels featuring 144 half-cut cells with 21.3% module efficiency. Anodized aluminum alloy frame withstands 5400 Pa mechanical snow/wind load. 25-year linear performance warranty.",
    category: "Electronics & Technology",
    subcategory: "Solar Energy Systems",
    price: "ETB 8,400 / Panel",
    priceAmount: 8400,
    moq: "10 Panels",
    unit: "PIECE",
    city: "Addis Ababa",
    district: "Bole Medhanialem Commercial",
    region: "Addis Ababa",
    condition: "Grade-A Brand New in Pallet",
    image: "https://images.unsplash.com/photo-1509391365360-2e959784a276?w=800&auto=format&fit=crop&q=80",
    contact: "+251911990011",
    email: "solar@ethiosunpower.et",
    sellerCompany: "EthioSun Commercial Solar Solutions",
    isVerified: true,
  },
  {
    title: "Pure Copper Armored Power Cable 4-Core (16mm² - 50mm²)",
    subtitle: "Heavy duty XLPE insulated underground electrical transmission cable for factories",
    description: "Conforms to IEC 60502-1 and Ethiopian electrical utility standards. Class 2 stranded plain annealed copper conductors, XLPE insulated, galvanized steel wire armor (SWA), and flame-retardant PVC outer sheath. Available on 100m and 500m wooden drums.",
    category: "Electronics & Technology",
    subcategory: "Cables & Wiring",
    price: "ETB 1,850 / Meter",
    priceAmount: 1850,
    moq: "100 Meters",
    unit: "METER",
    city: "Addis Ababa",
    district: "Akaki Kality Sub-City",
    region: "Addis Ababa",
    condition: "Factory Certified Reel",
    image: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=800&auto=format&fit=crop&q=80",
    contact: "+251911221144",
    email: "cables@ethiopianpowercable.et",
    sellerCompany: "Ethiopian Electric Cable Manufacturing",
    isVerified: true,
  },
];

async function seedLocalB2BProducts() {
  console.log("🌱 Starting Local B2B Wholesale Products database seeding...");

  let createdCount = 0;
  let updatedCount = 0;

  for (const item of SEED_LOCAL_B2B_PRODUCTS) {
    const existing = await prisma.localProduct.findFirst({
      where: {
        title: item.title,
        track: "B2B_WHOLESALE",
      },
    });

    if (!existing) {
      await prisma.localProduct.create({
        data: {
          track: "B2B_WHOLESALE",
          title: item.title,
          subtitle: item.subtitle,
          description: item.description,
          category: item.category,
          subcategory: item.subcategory,
          price: item.price,
          priceAmount: item.priceAmount,
          currency: "ETB",
          moq: item.moq,
          unit: item.unit,
          city: item.city,
          district: item.district,
          region: item.region,
          condition: item.condition,
          image: item.image,
          images: [item.image],
          contact: item.contact,
          email: item.email,
          sellerCompany: item.sellerCompany,
          isVerified: item.isVerified,
          status: "APPROVED",
        },
      });
      createdCount++;
    } else {
      await prisma.localProduct.update({
        where: { id: existing.id },
        data: {
          status: "APPROVED",
          category: item.category,
          price: item.price,
          moq: item.moq,
          unit: item.unit,
          sellerCompany: item.sellerCompany,
          isVerified: item.isVerified,
        },
      });
      updatedCount++;
    }
  }

  console.log(`✅ Seeded ${createdCount} new Local B2B products and updated ${updatedCount} products.`);
  const totalB2B = await prisma.localProduct.count({
    where: { track: "B2B_WHOLESALE", status: "APPROVED" },
  });
  console.log(`📊 Total Approved Local B2B Wholesale Products in DB: ${totalB2B}`);
}

seedLocalB2BProducts()
  .catch((e) => {
    console.error("❌ Seeding failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
