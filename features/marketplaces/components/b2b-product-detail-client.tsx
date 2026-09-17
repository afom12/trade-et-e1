"use client";

import React, { useState, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  Star,
  ShieldCheck,
  Truck,
  Lock,
  Globe,
  MapPin,
  Building2,
  CheckCircle2,
  Heart,
  ShoppingCart,
  MessageCircle,
  ArrowLeft,
  ChevronRight,
  Plus,
  Minus,
  Share2,
  X,
  FileText,
  Boxes,
  Award,
  Clock,
  BadgeCheck,
  PhoneCall,
  Sparkles,
  Phone,
} from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { MarketplaceFooter } from "@/features/marketplaces/components/marketplace-footer";
import { SaveProductButton } from "@/features/buyer-dashboard/components/save-product-button";
import { B2BProductShareModal } from "@/features/marketplaces/components/b2b-product-share-modal";
import { SmartLeadModal } from "@/components/smart-lead-modal";
import type { PackageData } from "@/components/package-card";
import { isAppwriteImage } from "@/lib/image-delivery";
import { SlidingProductCarousel } from "@/components/sliding-product-carousel";
import type { RelatedB2BProduct } from "@/lib/b2b-product-detail-data";

const MarketplacePackageGrid = dynamic(() =>
  import("@/components/marketplace-package-grid").then((module) => module.MarketplacePackageGrid),
);

export interface B2BProductDetail {
  id: string;
  companyId?: string | null;
  title: string;
  subtitle: string;
  category: string;
  country: string;
  price: string;
  moq: string;
  leadTime: string;
  port: string;
  paymentTerms: string;
  badge: string;
  badgeColor: string;
  mainImage: string;
  gallery: string[];
  tierPricing: Array<{ quantity: string; price: string }>;
  specs: Record<string, string>;
  supplier: {
    name: string;
    verified: boolean;
    years: number;
    businessType: string;
    responseRate: string;
    location: string;
    certifications: string[];
  };
  description: string;
}

const b2bDatabase: Record<string, B2BProductDetail> = {
  "b2b-1": {
    id: "b2b-1",
    title: "Premium Green Coffee Beans (Arabica)",
    subtitle: "Sidama / Yirgacheffe Grade 1",
    category: "Agriculture & Food",
    country: "Ethiopia",
    price: "USD 2,450 / Ton",
    moq: "1 Ton",
    leadTime: "10 - 20 Days",
    port: "Djibouti / Modjo Dry Port",
    paymentTerms: "L/C, T/T, Escrow",
    badge: "Hot Deal",
    badgeColor: "bg-emerald-700 text-white",
    mainImage: "/images/spices-bundle.png",
    gallery: ["/images/spices-bundle.png"],
    tierPricing: [
      { quantity: "1 - 5 Tons", price: "USD 2,450" },
      { quantity: "6 - 20 Tons", price: "USD 2,380" },
      { quantity: "21+ Tons", price: "USD 2,290" },
    ],
    specs: {
      "Origin": "Sidama / Yirgacheffe, Ethiopia",
      "Processing Method": "Fully Washed",
      "Screen Size": "Grade 1 (Screen 15+)",
      "Moisture Content": "10 - 11%",
      "Cup Score": "85+ SCA Points",
      "Packaging": "60kg GrainPro / Jute Bags",
    },
    supplier: {
      name: "Cargill Ethiopia Ltd.",
      verified: true,
      years: 15,
      businessType: "Exporter & Processor",
      responseRate: "97.8%",
      location: "Addis Ababa, Ethiopia",
      certifications: ["ISO 22000", "Fair Trade Certified", "Organic EU"],
    },
    description:
      "Export-grade Arabica green coffee sourced directly from Sidama and Yirgacheffe smallholder cooperatives. Fully washed processing, consistent cupping quality, and full traceability to origin.",
  },
  "b2b-2": {
    id: "b2b-2",
    title: "Mono Solar Panel 550W",
    subtitle: "Tier-1 High Efficiency PERC",
    category: "Machinery & Equipment",
    country: "Germany",
    price: "USD 0.28 / Watt",
    moq: "100 Pieces",
    leadTime: "10 - 15 Days",
    port: "Hamburg / Rotterdam",
    paymentTerms: "T/T, L/C",
    badge: "Verified Tech",
    badgeColor: "bg-emerald-600 text-white",
    mainImage: "/images/solar-water-pump.png",
    gallery: ["/images/solar-water-pump.png", "/images/tractor-100hp.png"],
    tierPricing: [
      { quantity: "100 - 499 Pieces", price: "USD 0.30 / W" },
      { quantity: "500 - 1,999 Pieces", price: "USD 0.28 / W" },
      { quantity: "2,000+ Pieces", price: "USD 0.25 / W" },
    ],
    specs: {
      "Maximum Power (Pmax)": "550W",
      "Module Efficiency": "21.3%",
      "Cell Type": "Monocrystalline PERC",
      "Dimensions": "2278 x 1134 x 35 mm",
      "Frame": "Anodized Aluminum Alloy",
      "Warranty": "25-Year Linear Power Output",
    },
    supplier: {
      name: "Global Solar Tech GmbH",
      verified: true,
      years: 12,
      businessType: "Manufacturer",
      responseRate: "99.1%",
      location: "Bavaria, Germany",
      certifications: ["TÜV Rheinland", "IEC 61215", "ISO 14001"],
    },
    description:
      "Tier-1 commercial grade solar panel modules designed for industrial rooftops, solar farms, and off-grid agricultural pumping systems.",
  },
  "b2b-3": {
    id: "b2b-3",
    title: "Agricultural Tractor 4WD 100HP",
    subtitle: "Heavy Duty Diesel with Implements",
    category: "Machinery & Equipment",
    country: "China",
    price: "USD 18,500 / Unit",
    moq: "1 Unit",
    leadTime: "15 - 25 Days",
    port: "Qingdao / Shanghai",
    paymentTerms: "L/C, T/T, Escrow",
    badge: "Top Verified",
    badgeColor: "bg-emerald-700 text-white",
    mainImage: "/images/tractor-100hp.png",
    gallery: ["/images/tractor-100hp.png", "/images/rice-milling-machine.png", "/images/solar-water-pump.png"],
    tierPricing: [
      { quantity: "1 - 5 Units", price: "USD 18,500" },
      { quantity: "6 - 20 Units", price: "USD 17,400" },
      { quantity: "21+ Units", price: "USD 16,200" },
    ],
    specs: {
      "Engine Power": "100 HP (73.5 kW)",
      "Drive Type": "4WD Four-Wheel Drive",
      "Fuel Type": "Diesel",
      "Transmission": "12F + 12R Shuttle Shift",
      "Hydraulic Output": "Dual Remote Valves",
      "PTO Speed": "540 / 1000 RPM",
      "Warranty": "2 Years / 2000 Hours",
    },
    supplier: {
      name: "Weifang Heavy Industry Co., Ltd.",
      verified: true,
      years: 8,
      businessType: "Manufacturer & Exporter",
      responseRate: "98.5%",
      location: "Shandong, China",
      certifications: ["ISO 9001", "CE Certified", "SGS Inspected"],
    },
    description:
      "Engineered for heavy-duty commercial farming, soil preparation, and multi-crop cultivation. Features high fuel efficiency, reinforced cabin, and universal PTO attachment compatibility.",
  },
  "b2b-4": {
    id: "b2b-4",
    title: "Industrial Commercial Flour Mill",
    subtitle: "High Capacity Grain Grinder 50T/D",
    category: "Machinery & Equipment",
    country: "China",
    price: "USD 5,800 / Unit",
    moq: "1 Unit",
    leadTime: "20 - 30 Days",
    port: "Tianjin / Qingdao",
    paymentTerms: "T/T, L/C",
    badge: "High Capacity",
    badgeColor: "bg-blue-700 text-white",
    mainImage: "/images/rice-milling-machine.png",
    gallery: ["/images/rice-milling-machine.png", "/images/tractor-100hp.png"],
    tierPricing: [
      { quantity: "1 - 2 Units", price: "USD 5,800" },
      { quantity: "3 - 5 Units", price: "USD 5,600" },
      { quantity: "6+ Units", price: "USD 5,300" },
    ],
    specs: {
      "Capacity": "50 Tons / Day",
      "Power": "75 kW Three-Phase Motor",
      "Output Fineness": "Adjustable 30 - 150 Mesh",
      "Material": "Food-Grade Stainless Steel",
      "Automation Level": "PLC Automatic Control",
      "Warranty": "18 Months",
    },
    supplier: {
      name: "Henan Food Machinery Co., Ltd.",
      verified: true,
      years: 11,
      businessType: "Manufacturer",
      responseRate: "96.4%",
      location: "Henan, China",
      certifications: ["ISO 9001", "CE Certified"],
    },
    description:
      "High-capacity industrial flour milling system built for commercial grain processors, offering adjustable fineness control and fully automated PLC operation.",
  },
  "b2b-5": {
    id: "b2b-5",
    title: "Organic Sesame Seeds (Humera)",
    subtitle: "99.9% Purity White Sesame",
    category: "Agriculture & Food",
    country: "Ethiopia",
    price: "USD 1,650 / Ton",
    moq: "5 Tons",
    leadTime: "12 - 18 Days",
    port: "Djibouti",
    paymentTerms: "L/C, T/T",
    badge: "Organic",
    badgeColor: "bg-emerald-600 text-white",
    mainImage: "/images/spices-bundle.png",
    gallery: ["/images/spices-bundle.png"],
    tierPricing: [
      { quantity: "5 - 20 Tons", price: "USD 1,650" },
      { quantity: "21 - 100 Tons", price: "USD 1,580" },
      { quantity: "100+ Tons", price: "USD 1,490" },
    ],
    specs: {
      "Origin": "Humera, Ethiopia",
      "Purity": "99.9%",
      "Oil Content": "50 - 52%",
      "Moisture": "Max 6%",
      "Packaging": "25kg / 50kg PP Bags",
      "Certification": "Organic EU, USDA Organic",
    },
    supplier: {
      name: "Olam International Group",
      verified: true,
      years: 20,
      businessType: "Exporter & Trader",
      responseRate: "99.0%",
      location: "Humera, Ethiopia",
      certifications: ["Organic EU", "USDA Organic", "ISO 22000"],
    },
    description:
      "Premium white Humera sesame seeds, hand-sorted for export purity and high oil content, sourced directly from northern Ethiopian growing regions.",
  },
  "b2b-6": {
    id: "b2b-6",
    title: "Industrial Grade Polymer Resin",
    subtitle: "HDPE / Polypropylene Granules",
    category: "Chemicals & Materials",
    country: "Germany",
    price: "USD 1,120 / Ton",
    moq: "2 Tons",
    leadTime: "20 - 30 Days",
    port: "Hamburg",
    paymentTerms: "T/T, L/C",
    badge: "Verified Supplier",
    badgeColor: "bg-slate-700 text-white",
    mainImage: "/images/spices-bundle.png",
    gallery: ["/images/spices-bundle.png"],
    tierPricing: [
      { quantity: "2 - 10 Tons", price: "USD 1,120" },
      { quantity: "11 - 50 Tons", price: "USD 1,080" },
      { quantity: "50+ Tons", price: "USD 1,020" },
    ],
    specs: {
      "Material Type": "HDPE / Polypropylene",
      "Melt Flow Index": "0.3 - 20 g/10min",
      "Density": "0.91 - 0.96 g/cm³",
      "Color": "Natural / Custom",
      "Packaging": "25kg Bags / Bulk Silo",
      "Application": "Injection & Blow Molding",
    },
    supplier: {
      name: "BASF SE Chemical Corp.",
      verified: true,
      years: 25,
      businessType: "Manufacturer",
      responseRate: "99.5%",
      location: "Ludwigshafen, Germany",
      certifications: ["ISO 9001", "REACH Compliant", "ISO 14001"],
    },
    description:
      "Industrial-grade polymer granules for injection molding, packaging, and pipe extrusion, manufactured to consistent global chemical industry standards.",
  },
  "b2b-7": {
    id: "b2b-7",
    title: "Red Kidney Beans (Export Grade)",
    subtitle: "HMC Machine Cleaned 99%",
    category: "Agriculture & Food",
    country: "Ethiopia",
    price: "USD 1,280 / Ton",
    moq: "5 Tons",
    leadTime: "10 - 15 Days",
    port: "Djibouti",
    paymentTerms: "L/C, T/T",
    badge: "Verified Export",
    badgeColor: "bg-emerald-600 text-white",
    mainImage: "/images/spices-bundle.png",
    gallery: ["/images/spices-bundle.png"],
    tierPricing: [
      { quantity: "5 - 20 Tons", price: "USD 1,280" },
      { quantity: "21 - 100 Tons", price: "USD 1,220" },
      { quantity: "100+ Tons", price: "USD 1,150" },
    ],
    specs: {
      "Purity": "99% Machine Cleaned",
      "Moisture": "Max 14%",
      "Admixture": "Max 1%",
      "Packaging": "50kg PP Bags",
      "Origin": "Rift Valley, Ethiopia",
      "Crop Year": "Current Season",
    },
    supplier: {
      name: "Ethiopian Agri Produce PLC",
      verified: true,
      years: 9,
      businessType: "Exporter",
      responseRate: "95.0%",
      location: "Rift Valley, Ethiopia",
      certifications: ["Phytosanitary Certified", "ISO 22000"],
    },
    description:
      "HMC machine-cleaned red kidney beans at 99% purity, sourced from the Rift Valley region and processed to strict export-grade specifications.",
  },
  "b2b-8": {
    id: "b2b-8",
    title: "100% Ethiopian Organic Cotton Yarn",
    subtitle: "Combed Ring Spun 30s/1",
    category: "Textile & Apparel",
    country: "Ethiopia",
    price: "USD 4.20 / kg",
    moq: "500 kg",
    leadTime: "15 - 20 Days",
    port: "Djibouti",
    paymentTerms: "T/T, L/C",
    badge: "100% Organic",
    badgeColor: "bg-amber-600 text-white",
    mainImage: "/images/spices-bundle.png",
    gallery: ["/images/spices-bundle.png"],
    tierPricing: [
      { quantity: "500 - 2,000 kg", price: "USD 4.20 / kg" },
      { quantity: "2,001 - 10,000 kg", price: "USD 4.00 / kg" },
      { quantity: "10,000+ kg", price: "USD 3.75 / kg" },
    ],
    specs: {
      "Yarn Count": "30s/1 Combed Ring Spun",
      "Material": "100% Organic Cotton",
      "Twist": "Standard Z-Twist",
      "Packaging": "Cone / Carton Export Pack",
      "Certification": "GOTS Organic, OEKO-TEX",
      "Color": "Natural / Bleached",
    },
    supplier: {
      name: "Hawassa Textile Mills",
      verified: true,
      years: 7,
      businessType: "Manufacturer & Exporter",
      responseRate: "94.0%",
      location: "Hawassa, Ethiopia",
      certifications: ["GOTS Organic", "OEKO-TEX Standard 100"],
    },
    description:
      "Combed ring-spun organic cotton yarn produced at Hawassa Industrial Park, suitable for premium knitwear and woven apparel export markets.",
  },
  "b2b-9": {
    id: "b2b-9",
    title: "Portland Cement (Grade 42.5N)",
    subtitle: "High Strength Bulk Construction",
    category: "Construction & Building",
    country: "Ethiopia",
    price: "USD 110 / Ton",
    moq: "50 Tons",
    leadTime: "5 - 10 Days",
    port: "Modjo Dry Port / Djibouti",
    paymentTerms: "T/T, L/C",
    badge: "Bulk Supplier",
    badgeColor: "bg-orange-600 text-white",
    mainImage: "/images/rice-milling-machine.png",
    gallery: ["/images/rice-milling-machine.png"],
    tierPricing: [
      { quantity: "50 - 200 Tons", price: "USD 110" },
      { quantity: "201 - 1,000 Tons", price: "USD 105" },
      { quantity: "1,000+ Tons", price: "USD 98" },
    ],
    specs: {
      "Grade": "42.5N",
      "Compressive Strength": "42.5 MPa (28-Day)",
      "Setting Time": "Initial 45 min / Final 600 min",
      "Packaging": "50kg Bags / Bulk Tanker",
      "Fineness": "320 - 380 m²/kg",
      "Standard": "EN 197-1 / Ethiopian ES",
    },
    supplier: {
      name: "Derba Midroc Cement PLC",
      verified: true,
      years: 14,
      businessType: "Manufacturer",
      responseRate: "96.0%",
      location: "Oromia, Ethiopia",
      certifications: ["ISO 9001", "Ethiopian Standards Agency Certified"],
    },
    description:
      "High-strength bulk Portland cement for large-scale construction and infrastructure projects, produced under strict quality control and Ethiopian Standards certification.",
  },
  "b2b-10": {
    id: "b2b-10",
    title: "Solar Deep Well Water Pump 15HP",
    subtitle: "Submersible Direct Drive System",
    category: "Machinery & Equipment",
    country: "Germany",
    price: "USD 1,450 / Unit",
    moq: "1 Unit",
    leadTime: "10 - 15 Days",
    port: "Hamburg",
    paymentTerms: "T/T, L/C",
    badge: "Hot Deal",
    badgeColor: "bg-emerald-700 text-white",
    mainImage: "/images/solar-water-pump.png",
    gallery: ["/images/solar-water-pump.png"],
    tierPricing: [
      { quantity: "1 - 5 Units", price: "USD 1,450" },
      { quantity: "6 - 20 Units", price: "USD 1,380" },
      { quantity: "21+ Units", price: "USD 1,290" },
    ],
    specs: {
      "Power Rating": "15 HP (11 kW)",
      "Max Head": "Up to 150m",
      "Flow Rate": "Up to 45 m³/h",
      "Pipe Diameter": "6-inch Borehole Compatible",
      "Motor Type": "Submersible Direct Drive",
      "Warranty": "3 Years",
    },
    supplier: {
      name: "LORENTZ Solar Pumps GmbH",
      verified: true,
      years: 18,
      businessType: "Manufacturer",
      responseRate: "99.0%",
      location: "Bavaria, Germany",
      certifications: ["TÜV Certified", "ISO 9001"],
    },
    description:
      "Submersible solar-powered deep well pump system designed for agricultural irrigation and rural water supply in off-grid regions.",
  },
  "b2b-11": {
    id: "b2b-11",
    title: "Fresh Cut Flowers (Rhodos Roses)",
    subtitle: "Stem Length 60cm Premium Red",
    category: "Agriculture & Food",
    country: "Ethiopia",
    price: "USD 0.38 / Stem",
    moq: "5,000 Stems",
    leadTime: "2 - 4 Days (Air Freight)",
    port: "Bole International Airport",
    paymentTerms: "T/T, L/C",
    badge: "Fresh Direct",
    badgeColor: "bg-rose-600 text-white",
    mainImage: "/images/spices-bundle.png",
    gallery: ["/images/spices-bundle.png"],
    tierPricing: [
      { quantity: "5,000 - 20,000 Stems", price: "USD 0.38" },
      { quantity: "20,001 - 100,000 Stems", price: "USD 0.34" },
      { quantity: "100,000+ Stems", price: "USD 0.29" },
    ],
    specs: {
      "Stem Length": "60cm Premium Grade",
      "Color": "Deep Red",
      "Vase Life": "12 - 14 Days",
      "Packaging": "Bunches of 25, Refrigerated Cartons",
      "Farm Certification": "MPS-ABC, GlobalG.A.P.",
      "Cooling Chain": "Cold Chain from Farm to Airport",
    },
    supplier: {
      name: "Ziway Rose Farms PLC",
      verified: true,
      years: 12,
      businessType: "Grower & Exporter",
      responseRate: "98.0%",
      location: "Ziway, Ethiopia",
      certifications: ["MPS-ABC Certified", "Fairtrade", "GlobalG.A.P."],
    },
    description:
      "Premium 60cm red rose stems grown at Lake Ziway, harvested and cold-chain packed for same-week air freight delivery to European and Middle Eastern flower auctions.",
  },
  "b2b-12": {
    id: "b2b-12",
    title: "Pure White Ethiopian Honey",
    subtitle: "Unfiltered Raw Organic Honey",
    category: "Agriculture & Food",
    country: "Ethiopia",
    price: "USD 5,400 / Ton",
    moq: "500 kg",
    leadTime: "15 - 20 Days",
    port: "Djibouti",
    paymentTerms: "L/C, T/T",
    badge: "Pure Organic",
    badgeColor: "bg-amber-600 text-white",
    mainImage: "/images/spices-bundle.png",
    gallery: ["/images/spices-bundle.png"],
    tierPricing: [
      { quantity: "500 - 2,000 kg", price: "USD 5,400 / Ton" },
      { quantity: "2,001 - 10,000 kg", price: "USD 5,200 / Ton" },
      { quantity: "10,000+ kg", price: "USD 4,900 / Ton" },
    ],
    specs: {
      "Moisture Content": "Max 18%",
      "HMF Level": "Below 40 mg/kg",
      "Color": "White / Extra Light Amber",
      "Packaging": "25kg Pails / Drums",
      "Certification": "Organic EU, Fair Trade",
      "Harvest Season": "Oct - Dec",
    },
    supplier: {
      name: "Tigray Honey Exporters Union",
      verified: true,
      years: 6,
      businessType: "Cooperative Exporter",
      responseRate: "92.0%",
      location: "Tigray, Ethiopia",
      certifications: ["Organic EU", "Fair Trade"],
    },
    description:
      "Unfiltered raw white honey harvested by cooperative beekeepers in Tigray, prized for its light color, mild flavor, and minimal processing.",
  },
  "951": {
    id: "951",
    title: "Fresh Avocado (Grade A Hass)",
    subtitle: "Export Quality Fresh Hass Avocado",
    category: "Agriculture & Food",
    country: "Ethiopia",
    price: "Inquire for Bulk Price",
    moq: "1 Container",
    leadTime: "7 - 12 Days",
    port: "Djibouti / Bole Airport",
    paymentTerms: "L/C, T/T, Escrow",
    badge: "Approved",
    badgeColor: "bg-emerald-700 text-white",
    mainImage: "https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/0fynuljwkaa9/view?project=66fa8216001614a2f7cd",
    gallery: ["https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/0fynuljwkaa9/view?project=66fa8216001614a2f7cd"],
    tierPricing: [
      { quantity: "1 Container", price: "Market Rate" },
      { quantity: "2 - 5 Containers", price: "Discounted Rate" },
      { quantity: "6+ Containers", price: "Direct Farm Rate" },
    ],
    specs: {
      "Variety": "Hass Avocado",
      "Quality": "Grade A Export Quality",
      "Origin": "Addis Ababa / SNNPR, Ethiopia",
      "Packaging": "4kg / 10kg Cold-Chain Cartons",
      "Contact Phone": "+251904944444",
      "Contact Email": "customerservice@tradethiopia.com",
    },
    supplier: {
      name: "TradeEthiopia Fresh Produce Desk",
      verified: true,
      years: 10,
      businessType: "Verified Supplier",
      responseRate: "98.0%",
      location: "Addis Ababa, Ethiopia",
      certifications: ["GlobalG.A.P.", "Phytosanitary Certified"],
    },
    description:
      "Approved export-grade fresh Hass avocados harvested from certified Ethiopian orchards. Carefully cold-chain packed for international air and sea freight export.",
  },
  "950": {
    id: "950",
    title: "Sidama Coffee Grade 4",
    subtitle: "Export Green Coffee Beans",
    category: "Agriculture & Food",
    country: "Ethiopia",
    price: "Inquire for Bulk Price",
    moq: "1 Container",
    leadTime: "10 - 20 Days",
    port: "Djibouti Port",
    paymentTerms: "L/C, T/T",
    badge: "Approved",
    badgeColor: "bg-emerald-700 text-white",
    mainImage: "https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/hgo2kdwl1i9/view?project=66fa8216001614a2f7cd",
    gallery: ["https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/hgo2kdwl1i9/view?project=66fa8216001614a2f7cd"],
    tierPricing: [
      { quantity: "1 Container", price: "Market Rate" },
      { quantity: "2 - 5 Containers", price: "Direct Exporter Rate" },
    ],
    specs: {
      "Grade": "Sidama Grade 4",
      "Origin": "Sidama Region, Ethiopia",
      "Processing": "Natural / Sun-Dried",
      "Packaging": "60kg GrainPro Jute Bags",
      "Contact Phone": "+971 52 943 5378",
      "Contact Email": "info@sajoet.com",
    },
    supplier: {
      name: "Sajoet Coffee Exporters",
      verified: true,
      years: 8,
      businessType: "Exporter",
      responseRate: "96.0%",
      location: "Sidama Region, Ethiopia",
      certifications: ["Coffee Exporter License"],
    },
    description:
      "Natural sun-dried Sidama Grade 4 green coffee beans offering rich body and fruity aroma notes. Export-ready in 60kg GrainPro lined jute bags.",
  },
  "948": {
    id: "948",
    title: "Lupini Beans (Machine Cleaned 99%)",
    subtitle: "Export Quality White Lupini Beans",
    category: "Agriculture & Food",
    country: "Ethiopia",
    price: "Inquire for Bulk Price",
    moq: "1 Container",
    leadTime: "10 - 15 Days",
    port: "Djibouti Port",
    paymentTerms: "L/C, T/T",
    badge: "Approved",
    badgeColor: "bg-emerald-700 text-white",
    mainImage: "https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/y6q1w5050n/view?project=66fa8216001614a2f7cd",
    gallery: ["https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/y6q1w5050n/view?project=66fa8216001614a2f7cd"],
    tierPricing: [
      { quantity: "1 Container", price: "Market Rate" },
      { quantity: "2+ Containers", price: "Wholesale Rate" },
    ],
    specs: {
      "Purity": "99% Machine Cleaned",
      "Origin": "Gondar, Ethiopia",
      "Packaging": "50kg PP Bags",
      "Contact Phone": "+251911688948",
      "Contact Email": "eferataimportandexportplc@gmail.com",
    },
    supplier: {
      name: "Eferata Import & Export PLC",
      verified: true,
      years: 9,
      businessType: "Exporter & Trader",
      responseRate: "97.0%",
      location: "Gondar, Ethiopia",
      certifications: ["Phytosanitary Certified"],
    },
    description:
      "HMC machine-cleaned 99% purity white lupini beans sourced from Gondar, Ethiopia. Processed and bagged to international export standards.",
  },
  "947": {
    id: "947",
    title: "Ethiopian Chile Pepper (Red Spice)",
    subtitle: "Pure Ethiopian Dried Red Pepper",
    category: "Agriculture & Food",
    country: "Ethiopia",
    price: "Inquire for Bulk Price",
    moq: "100 kg",
    leadTime: "5 - 10 Days",
    port: "Djibouti / Air Freight",
    paymentTerms: "T/T, Escrow",
    badge: "Approved",
    badgeColor: "bg-emerald-700 text-white",
    mainImage: "https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/iutvlxausfj/view?project=66fa8216001614a2f7cd",
    gallery: ["https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/iutvlxausfj/view?project=66fa8216001614a2f7cd"],
    tierPricing: [
      { quantity: "100 - 500 kg", price: "Standard Rate" },
      { quantity: "500+ kg", price: "Bulk Rate" },
    ],
    specs: {
      "Variety": "Ethiopian Mareko Red Pepper",
      "Form": "Whole / Coarse Ground",
      "Origin": "Mareko, Ethiopia",
      "Contact Phone": "+251995768121",
      "Contact Email": "abinetyemariam@gmail.com",
    },
    supplier: {
      name: "Abinet Yemariam Spices",
      verified: true,
      years: 6,
      businessType: "Spice Processor",
      responseRate: "95.0%",
      location: "Mareko, Ethiopia",
      certifications: ["Food Quality Inspection"],
    },
    description:
      "Authentic Ethiopian dried red chile pepper harvested from Mareko region. High pungency, deep red color, and natural flavor profile.",
  },
  "946": {
    id: "946",
    title: "Red Kidney Beans (Export Quality)",
    subtitle: "HMC Machine Cleaned 99%",
    category: "Agriculture & Food",
    country: "Ethiopia",
    price: "Inquire for Bulk Price",
    moq: "2 Containers",
    leadTime: "10 - 15 Days",
    port: "Djibouti Port",
    paymentTerms: "L/C, T/T",
    badge: "Approved",
    badgeColor: "bg-emerald-700 text-white",
    mainImage: "https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/2iatac0tyqv/view?project=66fa8216001614a2f7cd",
    gallery: ["https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/2iatac0tyqv/view?project=66fa8216001614a2f7cd"],
    tierPricing: [
      { quantity: "2 - 5 Containers", price: "Market Rate" },
      { quantity: "6+ Containers", price: "Bulk Export Rate" },
    ],
    specs: {
      "Purity": "99% Machine Cleaned",
      "Origin": "Rift Valley, Ethiopia",
      "Packaging": "50kg PP Bags",
      "Contact Phone": "+251988867778",
      "Contact Email": "eferataimportandexportplc@gmail.com",
    },
    supplier: {
      name: "Eferata Import & Export PLC",
      verified: true,
      years: 9,
      businessType: "Exporter",
      responseRate: "97.0%",
      location: "Rift Valley, Ethiopia",
      certifications: ["Phytosanitary Certified"],
    },
    description:
      "Machine-cleaned red kidney beans ready for bulk container shipment. Machine sorted to 99% purity for high-grade international buyers.",
  },
  "944": {
    id: "944",
    title: "Yirgacheffe Coffee Grade 1",
    subtitle: "Washed Specialty Coffee",
    category: "Agriculture & Food",
    country: "Ethiopia",
    price: "Inquire for Bulk Price",
    moq: "2 Containers",
    leadTime: "12 - 20 Days",
    port: "Djibouti Port",
    paymentTerms: "L/C, T/T",
    badge: "Approved",
    badgeColor: "bg-emerald-700 text-white",
    mainImage: "https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/ewww75aawvm/view?project=66fa8216001614a2f7cd",
    gallery: ["https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/ewww75aawvm/view?project=66fa8216001614a2f7cd"],
    tierPricing: [
      { quantity: "2 Containers", price: "Specialty Rate" },
      { quantity: "3+ Containers", price: "Contract Rate" },
    ],
    specs: {
      "Grade": "Grade 1 Washed",
      "Origin": "Yirgacheffe, Ethiopia",
      "Cupping Score": "87+ SCA Points",
      "Contact Phone": "+251911264009",
      "Contact Email": "kaliabu2@gmail.com",
    },
    supplier: {
      name: "Kaliabu Specialty Coffee PLC",
      verified: true,
      years: 11,
      businessType: "Specialty Exporter",
      responseRate: "98.5%",
      location: "Yirgacheffe, Ethiopia",
      certifications: ["Fair Trade", "Organic EU"],
    },
    description:
      "World-famous washed Yirgacheffe Grade 1 specialty green coffee beans featuring jasmine floral notes, bright citrus acidity, and refined clean cup character.",
  },
  "943": {
    id: "943",
    title: "Arabica Specialty Coffee (Guji Grade 1)",
    subtitle: "Organic Sun-Dried Guji Coffee",
    category: "Agriculture & Food",
    country: "Ethiopia",
    price: "Inquire for Bulk Price",
    moq: "6 Containers",
    leadTime: "14 - 21 Days",
    port: "Djibouti Port",
    paymentTerms: "L/C, T/T",
    badge: "Approved",
    badgeColor: "bg-emerald-700 text-white",
    mainImage: "https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/t5z5ebgef3h/view?project=66fa8216001614a2f7cd",
    gallery: ["https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/t5z5ebgef3h/view?project=66fa8216001614a2f7cd"],
    tierPricing: [
      { quantity: "6 - 10 Containers", price: "Direct Farm Rate" },
      { quantity: "11+ Containers", price: "Volume Discount" },
    ],
    specs: {
      "Origin": "Guji Zone, Ethiopia",
      "Grade": "Grade 1 Natural",
      "Packaging": "60kg GrainPro Bags",
      "Contact Phone": "+251911317966",
      "Contact Email": "muhabaahmedu@gmail.com",
    },
    supplier: {
      name: "Muhaba Ahmedu Coffee Union",
      verified: true,
      years: 14,
      businessType: "Cooperative Exporter",
      responseRate: "97.5%",
      location: "Guji Zone, Ethiopia",
      certifications: ["USDA Organic", "Fairtrade"],
    },
    description:
      "Organic Grade 1 natural Arabica coffee from Guji Zone, offering sweet peach, berry, and dark chocolate notes with deep body.",
  },
  "941": {
    id: "941",
    title: "Black Cardamom Powder (Ethiopian Korarima)",
    subtitle: "Pure Ethiopian Wild Cardamom",
    category: "Agriculture & Food",
    country: "Ethiopia",
    price: "Inquire for Bulk Price",
    moq: "100 kg",
    leadTime: "5 - 10 Days",
    port: "Djibouti / Bole Airport",
    paymentTerms: "T/T, Escrow",
    badge: "Approved",
    badgeColor: "bg-emerald-700 text-white",
    mainImage: "https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/jy2me5m3qn/view?project=66fa8216001614a2f7cd",
    gallery: ["https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/jy2me5m3qn/view?project=66fa8216001614a2f7cd"],
    tierPricing: [
      { quantity: "100 - 500 kg", price: "Standard Rate" },
      { quantity: "500+ kg", price: "Bulk Spice Rate" },
    ],
    specs: {
      "Item": "Korarima (Ethiopian Cardamom)",
      "Form": "Milled Powder",
      "Origin": "Kaffa, Ethiopia",
      "Contact Phone": "+251911417510",
      "Contact Email": "abinetyemariam@gmail.com",
    },
    supplier: {
      name: "Abinet Yemariam Spices",
      verified: true,
      years: 6,
      businessType: "Processor",
      responseRate: "95.0%",
      location: "Kaffa, Ethiopia",
      certifications: ["Quality Certified"],
    },
    description:
      "Pure Ethiopian black cardamom (Korarima) powder harvested from Kaffa rain forests. Highly aromatic spice for food processing and culinary exports.",
  },
  "939": {
    id: "939",
    title: "Natural Frankincense (Gum Resin)",
    subtitle: "Tigray & Ogaden Natural Frankincense",
    category: "Agriculture & Food",
    country: "Ethiopia",
    price: "Inquire for Bulk Price",
    moq: "1 Container",
    leadTime: "12 - 18 Days",
    port: "Djibouti Port",
    paymentTerms: "L/C, T/T",
    badge: "Approved",
    badgeColor: "bg-emerald-700 text-white",
    mainImage: "https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/rizr6h3x9ib/view?project=66fa8216001614a2f7cd",
    gallery: ["https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/rizr6h3x9ib/view?project=66fa8216001614a2f7cd"],
    tierPricing: [
      { quantity: "1 Container", price: "Export Rate" },
      { quantity: "2+ Containers", price: "Direct Resin Rate" },
    ],
    specs: {
      "Grade": "Natural Tear Resin",
      "Origin": "Tigray / Somali Region, Ethiopia",
      "Packaging": "50kg Bags",
      "Contact Phone": "+251911688948",
      "Contact Email": "eferataimportandexportplc@gmail.com",
    },
    supplier: {
      name: "Eferata Import & Export PLC",
      verified: true,
      years: 9,
      businessType: "Exporter",
      responseRate: "97.0%",
      location: "Tigray / Somali, Ethiopia",
      certifications: ["Export Resin License"],
    },
    description:
      "Natural tears of Ethiopian frankincense gum resin collected from Boswellia trees. Ideal for essential oil extraction, incense, and pharmaceutical industries.",
  },
  "937": {
    id: "937",
    title: "White Chickpea Flour (Pure Milled)",
    subtitle: "Grade A Ethiopian Chickpea Flour",
    category: "Agriculture & Food",
    country: "Ethiopia",
    price: "Inquire for Bulk Price",
    moq: "100 kg",
    leadTime: "5 - 10 Days",
    port: "Djibouti / Air Freight",
    paymentTerms: "T/T, Escrow",
    badge: "Approved",
    badgeColor: "bg-emerald-700 text-white",
    mainImage: "https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/e0jxwg2arot/view?project=66fa8216001614a2f7cd",
    gallery: ["https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/e0jxwg2arot/view?project=66fa8216001614a2f7cd"],
    tierPricing: [
      { quantity: "100 - 500 kg", price: "Standard Rate" },
      { quantity: "500+ kg", price: "Bulk Milling Rate" },
    ],
    specs: {
      "Material": "100% White Kabuli Chickpea",
      "Form": "Fine Powder",
      "Origin": "Bishoftu, Ethiopia",
      "Contact Phone": "+251911417510",
      "Contact Email": "abinetyemariam@gmail.com",
    },
    supplier: {
      name: "Abinet Yemariam Spices & Flour",
      verified: true,
      years: 6,
      businessType: "Miller & Exporter",
      responseRate: "95.0%",
      location: "Bishoftu, Ethiopia",
      certifications: ["Food Safety Certified"],
    },
    description:
      "Pure milled white chickpea flour (Besan) produced from high-protein Ethiopian chickpea crops. Gluten-free, non-GMO, and food-grade certified.",
  },
};

export interface B2BProductDetailClientProps {
  productId: string;
  initialProduct: B2BProductDetail | null;
  relatedProducts?: RelatedB2BProduct[];
}

export default function B2BProductDetailClient({
  productId,
  initialProduct,
  relatedProducts: initialRelated = [],
}: B2BProductDetailClientProps) {
  const [liveProduct, setLiveProduct] = useState<B2BProductDetail | null>(
    initialProduct || b2bDatabase[productId] || b2bDatabase["b2b-1"],
  );

  const fallbackRelated: RelatedB2BProduct[] = useMemo(() => {
    if (initialRelated && initialRelated.length > 0) return initialRelated;
    return Object.values(b2bDatabase)
      .filter((p) => p.id !== productId)
      .slice(0, 8)
      .map((p) => ({
        id: p.id,
        title: p.title,
        subtitle: p.subtitle,
        category: p.category,
        price: p.price,
        moq: p.moq,
        image: p.mainImage,
        location: p.country,
        supplierName: p.supplier.name,
        verified: true,
      }));
  }, [initialRelated, productId]);

  React.useEffect(() => {
    async function fetchLiveProduct() {
      if (initialProduct || b2bDatabase[productId]) return;
      try {
        const res = await fetch(`/api/admin/products?id=${encodeURIComponent(productId)}&status=Approved`);
        if (res.ok) {
          const data = await res.json();
          const found = (data.products || []).find((p: any) => String(p.id) === String(productId));
          if (found && (!found.status || found.status.toLowerCase() === "approved")) {
            const cleanTitle = found.productName || found.title || "Export Commodity";
            const cleanQuality = found.quality || found.subtitle || "Export Quality";
            const img = found.image || "https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/0fynuljwkaa9/view?project=66fa8216001614a2f7cd";

            setLiveProduct({
              id: String(found.id),
              companyId: found.companyId || null,
              title: cleanTitle,
              subtitle: cleanQuality,
              category: "Agriculture & Food",
              country: found.location || "Ethiopia",
              price: found.price || "Inquire for Bulk Price",
              moq: found.quantity || "1 Container",
              leadTime: "7 - 14 Days",
              port: found.destination || "Djibouti Port / Air Freight",
              paymentTerms: found.paymentTerm || "L/C, T/T, Escrow",
              badge: found.status || "Approved",
              badgeColor: "bg-emerald-700 text-white",
              mainImage: img,
              gallery: [img],
              tierPricing: [
                { quantity: found.quantity || "1 Container", price: found.price || "Market Rate" },
                { quantity: "2+ Containers", price: "Wholesale Rate" },
              ],
              specs: {
                "Product Title": cleanTitle,
                "Grade / Quality": cleanQuality,
                "Transaction Role": found.transaction || "Seller",
                "Destination Port": found.destination || "Djibouti Port",
                "Payment Term": found.paymentTerm || "Negotiable",
                "Contact Phone": found.contact || "+251904944444",
                "Contact Email": found.email || "info@tradethiopia.com",
                "Origin": found.location || "Ethiopia",
              },
              supplier: {
                name: found.email ? found.email.split("@")[0] : "Verified Ethiopian Supplier",
                verified: true,
                years: 8,
                businessType: "Exporter & Wholesale Supplier",
                responseRate: "98.0%",
                location: found.location || "Ethiopia",
                certifications: ["Phytosanitary Certified", "Export License"],
              },
              description: found.description || `Official export-grade listing for ${cleanTitle} (${cleanQuality}). Harvested and processed according to international export standards.`,
            });
          }
        }
      } catch (err) {
        console.error("Live product fetch error:", err);
      }
    }
    fetchLiveProduct();
  }, [initialProduct, productId]);

  const fallbackProduct = useMemo(() => {
    const foundJson = null as any;
    if (foundJson && foundJson.status && foundJson.status.toLowerCase() !== "approved") {
      return b2bDatabase["b2b-1"];
    }
    if (b2bDatabase[productId]) return b2bDatabase[productId];
    if (foundJson) {
      const cleanName = foundJson.productName ? foundJson.productName.trim() : "Export Commodity";
      const cleanQuality = foundJson.quality && foundJson.quality.trim() ? foundJson.quality.trim() : "Export Quality";
      return {
        id: String(foundJson.id),
        title: cleanName,
        subtitle: cleanQuality,
        category: "Agriculture & Food",
        country: "Ethiopia",
        price: foundJson.price && foundJson.price.trim() ? foundJson.price.trim() : "Inquire for Bulk Price",
        moq: foundJson.quantity && foundJson.quantity.trim() ? foundJson.quantity.trim() : "1 Container",
        leadTime: "7 - 14 Days",
        port: "Djibouti Port / Air Freight",
        paymentTerms: "L/C, T/T, Escrow",
        badge: foundJson.status || "Approved",
        badgeColor: "bg-emerald-700 text-white",
        mainImage: foundJson.image,
        gallery: [foundJson.image],
        tierPricing: [
          { quantity: foundJson.quantity || "1 Container", price: "Market Rate" },
          { quantity: "2+ Containers", price: "Wholesale Rate" },
        ],
        specs: {
          "Product": cleanName,
          "Grade / Quality": cleanQuality,
          "Contact Phone": foundJson.contact || "+251904944444",
          "Contact Email": foundJson.email || "customerservice@tradethiopia.com",
          "Origin": foundJson.location || "Ethiopia",
        },
        supplier: {
          name: foundJson.email ? foundJson.email.split("@")[0] : "Ethiopian Supplier",
          verified: true,
          years: 8,
          businessType: "Exporter & Trader",
          responseRate: "97.0%",
          location: foundJson.location || "Ethiopia",
          certifications: ["Phytosanitary Certified", "Export License"],
        },
        description: `Official export-grade listing for ${cleanName} (${cleanQuality}). Harvested and processed according to international export standards.`,
      };
    }
    return b2bDatabase["b2b-1"];
  }, [productId]);

  const product = liveProduct || fallbackProduct;
  const supplierPhone = product.specs["Contact Phone"] || "+251904944444";

  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const currentImage = selectedImage || product.mainImage;

  // Supplier RFQ and package callbacks both run through SmartLeadModal, so
  // there is a single lead-capture code path rather than a bespoke form per
  // page that can silently drift out of sync with the API.
  const [rfqModalOpen, setRfqModalOpen] = useState(false);
  const [profileGatingModalOpen, setProfileGatingModalOpen] = useState(false);
  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [selectedPkgForLead, setSelectedPkgForLead] = useState<PackageData | null>(null);
  const [shareModalOpen, setShareModalOpen] = useState(false);

  const openRfqModal = () => setRfqModalOpen(true);

  if (!liveProduct) {
    return (
      <div className="min-h-screen bg-slate-50 pt-32 text-center text-slate-600">
        Loading product from the database…
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#0b0f17] dark:text-slate-100 pb-0 pt-[118px] md:pt-[104px]">

      {/* Top Header Navigation */}
      <div className="bg-white dark:bg-[#111622] border-b border-slate-200 dark:border-slate-800 py-3 shadow-2xs">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "B2B Marketplace", href: "/marketplace/b2b" },
              { label: "Products Catalog", href: "/marketplace/b2b/products" },
              { label: product.title },
            ]}
          />
        </div>
      </div>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6">

        {/* Back Link */}
        <Link
          href="/marketplace/b2b/products"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Back to B2B Marketplace
        </Link>

        {/* Top Product Detail Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

          {/* Left: Product Images */}
          <div className="lg:col-span-6 space-y-4">
            <div className="relative w-full aspect-4/3 mb-3">
              <div className="absolute inset-0 overflow-hidden rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-md">
                <Image
                  src={currentImage}
                  alt={product.title}
                  fill
                  priority
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  unoptimized={isAppwriteImage(currentImage)}
                  className="object-cover"
                  onError={(e) => {
                    e.currentTarget.src = "/images/spices-bundle.png";
                  }}
                />
              </div>
              <span className={`absolute top-4 left-4 px-3 py-1 rounded-lg text-xs font-extrabold ${product.badgeColor}`}>
                {product.badge}
              </span>
              <span
                className="absolute bottom-0 right-3 z-10 flex max-w-[calc(100%-1.5rem)] translate-y-1/2 items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-extrabold leading-none text-[#075bbb] shadow-lg sm:right-5 sm:px-4 sm:text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-blue-400"
                title={`Supplier phone: ${supplierPhone}`}
                aria-label={`Supplier phone: ${supplierPhone}`}
              >
                <Phone className="h-3.5 w-3.5 shrink-0 text-[#0d9488] sm:h-4 sm:w-4" aria-hidden="true" />
                <span className="truncate">{supplierPhone}</span>
              </span>
            </div>

            {/* Thumbnails */}
            <div className="flex items-center gap-3 overflow-x-auto pb-1">
              {product.gallery.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImage(img)}
                  className={`relative h-20 w-20 rounded-xl bg-white dark:bg-slate-900 border overflow-hidden flex-shrink-0 transition ${selectedImage === img
                    ? "ring-2 ring-emerald-600 border-emerald-600"
                    : "border-slate-200 dark:border-slate-800 opacity-70 hover:opacity-100"
                    }`}
                >
                  <Image
                    src={img}
                    alt={`${product.title} ${idx}`}
                    fill
                    sizes="80px"
                    unoptimized={isAppwriteImage(img)}
                    className="object-cover"
                    onError={(e) => {
                      e.currentTarget.src = "/images/spices-bundle.png";
                    }}
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Right: Product Info & RFQ Action */}
          <div className="lg:col-span-6 space-y-5">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wide">
                <span>{product.category}</span>
                <span>•</span>
                <span>{product.country}</span>
              </div>

              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
                {product.title}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                {product.subtitle}
              </p>
            </div>

            {/* Price Tier Table */}
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xs space-y-3">
              <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Wholesale Tier Pricing
              </div>

              <div className="grid grid-cols-3 gap-2">
                {product.tierPricing.map((tier, i) => (
                  <div key={i} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 text-center">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                      {tier.quantity}
                    </div>
                    <div className="text-sm font-extrabold text-emerald-700 dark:text-emerald-400 mt-0.5">
                      {tier.price}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Commercial Parameters */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Min Order Quantity</span>
                <span className="font-extrabold text-slate-900 dark:text-white">{product.moq}</span>
              </div>

              <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Estimated Lead Time</span>
                <span className="font-extrabold text-slate-900 dark:text-white">{product.leadTime}</span>
              </div>

              <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Port of Loading</span>
                <span className="font-extrabold text-slate-900 dark:text-white">{product.port}</span>
              </div>

              <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Payment Terms</span>
                <span className="font-extrabold text-slate-900 dark:text-white">{product.paymentTerms}</span>
              </div>
            </div>

            {/* Verified Supplier Info Card */}
            <div className="p-4 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/60 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-sm text-slate-900 dark:text-white">
                    {product.supplier.name}
                  </span>
                  <CheckCircle2 className="h-4 w-4 text-blue-500 flex-shrink-0" />
                </div>
                <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white font-bold text-[10px]">
                  Verified Supplier
                </span>
              </div>

              <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-300">
                <span>{product.supplier.businessType}</span>
                <span>•</span>
                <span>{product.supplier.years} Yrs Verified</span>
                <span>•</span>
                <span>Response Rate: {product.supplier.responseRate}</span>
              </div>
            </div>

            {/* Primary Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
              <button
                type="button"
                onClick={openRfqModal}
                aria-haspopup="dialog"
                aria-expanded={rfqModalOpen}
                className="w-full sm:flex-1 flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-lg shadow-emerald-600/30 transition-all active:scale-95"
              >
                <PhoneCall className="h-4 w-4" /> Contact Supplier
              </button>

              {/* The public storefront is free to browse; only the contact
                  details inside it are package-gated (and gated server-side). */}
              {liveProduct?.companyId ? (
                <Link
                  href={`/company/${liveProduct.companyId}`}
                  className="w-full sm:flex-1 flex items-center justify-center gap-2 py-3 px-5 rounded-xl border-2 border-slate-300 dark:border-slate-700 font-bold text-sm text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all active:scale-95"
                >
                  <Building2 className="h-4 w-4 text-emerald-600" /> Supplier Profile
                </Link>
              ) : (
                <Link
                  href="/marketplace/b2b/suppliers"
                  className="w-full sm:flex-1 flex items-center justify-center gap-2 py-3 px-5 rounded-xl border-2 border-slate-300 dark:border-slate-700 font-bold text-sm text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all active:scale-95"
                >
                  <Building2 className="h-4 w-4 text-emerald-600" /> Browse Verified Suppliers
                </Link>
              )}

              {liveProduct && (
                <SaveProductButton
                  b2bProductId={liveProduct.id}
                  variant="labeled"
                  className="w-full py-3 sm:w-auto"
                />
              )}

              {liveProduct && (
                <button
                  type="button"
                  aria-label="Share product with detail caption"
                  title="Share product with detailed specifications and link"
                  onClick={() => setShareModalOpen(true)}
                  className="w-full sm:w-auto flex items-center justify-center gap-2 py-3 px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-sm shadow-xs transition-all active:scale-95 cursor-pointer"
                >
                  <Share2 className="h-4 w-4 text-[#0d9488]" />
                  <span>Share</span>
                </button>
              )}
            </div>

          </div>
        </div>

        {/* Specifications & Description Tabs */}
        <section className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xs space-y-4">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
            Technical Specifications & Details
          </h2>

          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {product.description}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            {Object.entries(product.specs).map(([key, val]) => (
              <div key={key} className="flex justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs">
                <span className="text-slate-500 font-medium">{key}</span>
                <span className="font-bold text-slate-900 dark:text-white">{val}</span>
              </div>
            ))}
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════
            RELATED WHOLESALE PRODUCTS & SIMILAR SUPPLIER DEALS
            ═══════════════════════════════════════════════════════════ */}
        <section className="hidden space-y-4 pt-6 border-t border-slate-200 dark:border-slate-800">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1 rounded-md border border-emerald-200 dark:border-emerald-800">
                RECOMMENDED SUPPLIER OFFERS
              </span>
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white mt-1">
                Related Products & Similar Wholesale Deals
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Explore similar verified B2B products from top suppliers in {product.category}
              </p>
            </div>

            <Link
              href="/marketplace/b2b#featured-products"
              className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 shrink-0"
            >
              <span>View All Wholesale Products</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Related Products Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {Object.values(b2bDatabase)
              .filter((p) => p.id !== product.id)
              .slice(0, 4)
              .map((relItem) => (
                <div
                  key={relItem.id}
                  className="group relative flex flex-col justify-between rounded-3xl bg-white dark:bg-slate-900 p-4 border border-slate-200/80 dark:border-slate-800 shadow-2xs hover:shadow-xl hover:border-emerald-500/50 transition-all duration-300 space-y-3"
                >
                  <div className="space-y-3">
                    <div className="relative w-full h-40 rounded-2xl overflow-hidden bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-800">
                      <Image
                        src={relItem.mainImage}
                        alt={relItem.title}
                        fill
                        sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                        unoptimized={isAppwriteImage(relItem.mainImage)}
                        className="object-cover group-hover:scale-105 transition duration-500"
                        onError={(e) => {
                          e.currentTarget.src = "/images/spices-bundle.png";
                        }}
                      />
                      <span className={`absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md text-[9.5px] font-extrabold ${relItem.badgeColor}`}>
                        {relItem.badge}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[10px] font-bold text-slate-400">
                        <span>{relItem.category}</span>
                        <span>📍 {relItem.country}</span>
                      </div>
                      <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white line-clamp-1 group-hover:text-emerald-600 transition-colors">
                        {relItem.title}
                      </h4>
                      <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                        {relItem.price}
                      </p>
                      <div className="text-[10px] text-slate-500 font-medium">
                        MOQ: <span className="font-bold text-slate-700 dark:text-slate-300">{relItem.moq}</span>
                      </div>
                    </div>
                  </div>

                  <Link
                    href={`/marketplace/b2b/product/${relItem.id}`}
                    className="w-full py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-emerald-600 dark:hover:bg-emerald-600 text-slate-800 dark:text-slate-200 hover:text-white text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-xs"
                  >
                    <span>View Detail</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ))}
          </div>
        </section>

      </main>

      {/* Supplier Profile Package Required Gating Popup Modal */}
      {profileGatingModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 overflow-y-auto animate-in fade-in">
          <div className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-6">
            <button
              type="button"
              onClick={() => setProfileGatingModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Header Banner */}
            <div className="text-center max-w-xl mx-auto space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 text-xs font-extrabold uppercase tracking-wider">
                <Lock className="w-3.5 h-3.5" /> Premium Gated Feature
              </div>
              <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                Supplier Profile Access Requires a Package
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Full company profiles, direct mobile numbers, factory registration certificates, and trade history for <strong>{product.supplier.name}</strong> are available to TradeEthiopia B2B Membership subscribers.
              </p>
            </div>

            {/* Recommended Packages Grid */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-500" /> Recommended B2B Packages
                </h4>
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">Unlock Profiles Instantly</span>
              </div>

              <MarketplacePackageGrid
                track="INTERNATIONAL_B2B"
                onContactSales={(pkg) => {
                  setProfileGatingModalOpen(false);
                  setSelectedPkgForLead(pkg);
                  setLeadModalOpen(true);
                }}
              />
            </div>

            {/* Footer / Direct WhatsApp Option */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50 dark:bg-slate-800/40 p-4 rounded-2xl">
              <div className="text-center sm:text-left">
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200">Need immediate help unlocking a supplier profile?</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Speak directly with our Trade Desk sourcing representative.</p>
              </div>

              <a
                href="https://wa.me/251904944444?text=Hello%20TradeEthiopia%2C%20I%20want%20to%20unlock%20supplier%20profiles%20and%20subscribe%20to%20a%20B2B%20package."
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-xs shadow hover:bg-emerald-500 transition shrink-0"
              >
                <MessageCircle className="w-4 h-4" /> WhatsApp
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Package Callback Lead Modal */}
      {leadModalOpen ? <SmartLeadModal
        isOpen={leadModalOpen}
        onClose={() => {
          setLeadModalOpen(false);
          setSelectedPkgForLead(null);
        }}
        // A sales/subscription lead, not a supplier inquiry — deliberately
        // carries no product or company id so it stays with the trade desk.
        // The product name is included purely as context for whoever answers.
        defaultItemRequested={
          selectedPkgForLead
            ? `Subscription Request for ${selectedPkgForLead.name} — enquired from "${product.title}"`
            : `Supplier Profile Access — "${product.title}" (${product.supplier.name})`
        }
        defaultAmount={selectedPkgForLead ? `${selectedPkgForLead.price} ETB / Year` : ""}
        source="PACKAGE_UPGRADE"
        track="international_b2b"
      /> : null}

      {/* ════ RELATED CATEGORY PRODUCTS SLIDER ════ */}
      {fallbackRelated.length > 0 && (
        <div className="mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-10 py-10 border-t border-slate-200 dark:border-slate-800">
          <SlidingProductCarousel
            title={`More in ${product.category}`}
            subtitle="Explore related export & wholesale listings from verified Ethiopian suppliers"
            icon={<Sparkles className="w-5 h-5 text-emerald-600" />}
            viewAllHref={`/marketplace/b2b/products?category=${encodeURIComponent(product.category)}`}
            viewAllText="View Wholesale Catalog →"
            itemCount={fallbackRelated.length}
          >
            {fallbackRelated.map((item) => (
              <Link
                key={item.id}
                href={`/marketplace/b2b/product/${item.id}`}
                className="group flex flex-col justify-between w-[200px] sm:w-[230px] md:w-[250px] shrink-0 snap-start rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5 shadow-2xs hover:shadow-md hover:border-emerald-500/40 transition duration-300"
              >
                <div>
                  <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-slate-50 dark:bg-slate-800 mb-3 flex items-center justify-center p-2 border border-slate-100 dark:border-slate-800">
                    <Image
                      src={item.image}
                      alt={item.title}
                      fill
                      className="object-contain p-2 transition duration-300 group-hover:scale-105"
                      unoptimized={isAppwriteImage(item.image)}
                    />
                    <span className="absolute top-2 left-2 text-[8.5px] font-black uppercase px-2 py-0.5 rounded-md bg-emerald-700 text-white shadow-xs">
                      Wholesale
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[9px] px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 font-extrabold border border-emerald-200/50 uppercase dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800">
                        MOQ: {item.moq}
                      </span>
                      {item.verified && (
                        <span className="text-[9px] text-emerald-600 flex items-center gap-0.5 font-bold" title="Verified Supplier">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        </span>
                      )}
                    </div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white line-clamp-2 group-hover:text-emerald-600 transition min-h-[32px]">
                      {item.title}
                    </h4>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                      🏢 {item.supplierName}
                    </p>
                  </div>
                </div>

                <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 mt-2.5 flex items-baseline justify-between gap-1">
                  <p className="text-xs font-black text-emerald-700 dark:text-emerald-400 truncate">{item.price}</p>
                  <p className="text-[9.5px] text-slate-400 font-medium truncate">📍 {item.location.split(",")[0]}</p>
                </div>
              </Link>
            ))}
          </SlidingProductCarousel>
        </div>
      )}

      {/* WORLD-CLASS MARKETPLACE FOOTER */}
      <MarketplaceFooter />

      {/* Direct supplier RFQ — same lead-capture component used everywhere,
          targeted at this listing so it lands in the supplier's leads inbox. */}
      <SmartLeadModal
        isOpen={rfqModalOpen}
        onClose={() => setRfqModalOpen(false)}
        defaultItemRequested={product.title}
        defaultAmount={product.moq || ""}
        source="PRODUCT_INQUIRY"
        track="international_b2b"
        targetCompanyId={liveProduct?.companyId || undefined}
        b2bProductId={liveProduct?.id || undefined}
      />

      {/* Product Share Modal with Rich Detail Caption */}
      <B2BProductShareModal
        product={liveProduct ? {
          id: liveProduct.id,
          title: liveProduct.title,
          subtitle: liveProduct.subtitle,
          category: liveProduct.category,
          price: liveProduct.price,
          moq: liveProduct.moq,
          image: currentImage,
          supplier: liveProduct.supplier?.name,
          location: liveProduct.specs?.["Origin"] || liveProduct.supplier?.location,
          contact: supplierPhone,
          detailUrl: `/marketplace/b2b/product/${liveProduct.id}`,
        } : null}
        isOpen={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
      />

    </div>
  );
}
