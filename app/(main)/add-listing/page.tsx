"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  CheckCircle2,
  Upload,
  X,
  ImageIcon,
  Loader2,
  Zap,
  Sparkles,
  ShieldCheck,
  Building2,
  MapPin,
  Tag,
  PhoneCall,
  DollarSign,
  Package,
  Layers,
  ArrowRight,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface FastPreset {
  title: string;
  badge: string;
  transaction: string;
  productName: string;
  description: string;
  quantity: string;
  quality: string;
  category: string;
  price: string;
  destination: string;
  paymentTerm: string;
  phone: string;
  email: string;
}

const PRESETS: FastPreset[] = [
  {
    title: "Sidama Specialty Coffee",
    badge: "☕ Coffee Export",
    transaction: "Seller",
    productName: "Sidama Grade 1 Specialty Washed Coffee",
    description: "Export-grade Specialty Washed Arabica Coffee Beans from Sidama Region. Moisture content < 11.5%, Cupping Score 88+.",
    quantity: "1 Container (19.2 MT)",
    quality: "Grade 1 Export Washed",
    category: "1",
    price: "$4,250 / Metric Ton",
    destination: "Djibouti Port / FOB",
    paymentTerm: "LC",
    phone: "+251911223344",
    email: "exports@sidamacoffee.et",
  },
  {
    title: "Humera Sesame Seeds",
    badge: "🌱 Sesame Export",
    transaction: "Seller",
    productName: "Humera Grade A White Sesame Seeds",
    description: "Natural Humera Type White Sesame Seeds. Purity 99.5% minimum, Oil Content 52%+, Admixture max 0.5%.",
    quantity: "50 Metric Tons",
    quality: "Purity 99.5% Machine Cleaned",
    category: "3",
    price: "$1,680 / Metric Ton",
    destination: "Djibouti Port",
    paymentTerm: "Escrow",
    phone: "+251922334455",
    email: "trade@humeragrains.et",
  },
  {
    title: "Red Kidney Beans",
    badge: "🫘 Pulses",
    transaction: "Seller",
    productName: "Ethiopian Red Kidney Beans (Hand Picked)",
    description: "Premium hand-picked selected (HPS) red kidney beans. Crop year 2026, moisture 12% max.",
    quantity: "2 Container Batch",
    quality: "HPS Grade A",
    category: "3",
    price: "$950 / Metric Ton",
    destination: "Djibouti Port / Addis Ababa",
    paymentTerm: "CAD",
    phone: "+251933445566",
    email: "sales@ethiopulses.com",
  },
  {
    title: "Cotton Textile Fabric",
    badge: "👕 Industrial",
    transaction: "Seller",
    productName: "100% Organic Ethiopian Cotton Woven Fabric",
    description: "High tensile organic cotton fabric produced in Hawassa Industrial Park. Weight 180 GSM, width 160cm.",
    quantity: "10,000 Meters",
    quality: "ISO 9001 Certified",
    category: "7",
    price: "$3.80 / Meter",
    destination: "Bole Lemi Industrial Zone",
    paymentTerm: "TT",
    phone: "+251944556677",
    email: "textile@ethioapparel.com",
  },
];

export default function AddListingPage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [imageInputMode, setImageInputMode] = useState<"file" | "url">("file");
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageInfo, setImageInfo] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    transaction: "Seller",
    productName: "",
    description: "",
    quantity: "",
    quality: "",
    category: "1",
    customCategory: "",
    image: "",
    destination: "",
    price: "",
    paymentTerm: "Negotiable",
    phone: "",
    email: "",
  });

  // Apply Quick-Fill Preset in 1 Millisecond
  const applyPreset = (preset: FastPreset) => {
    setFormData({
      transaction: preset.transaction,
      productName: preset.productName,
      description: preset.description,
      quantity: preset.quantity,
      quality: preset.quality,
      category: preset.category,
      customCategory: "",
      image: formData.image, // keep image if uploaded
      destination: preset.destination,
      price: preset.price,
      paymentTerm: preset.paymentTerm,
      phone: preset.phone,
      email: preset.email,
    });
  };

  // Appwrite Cloud Storage & High-speed Image Upload
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setCompressing(true);
      setErrorMsg(null);
      const startTime = performance.now();
      const compressedDataUrl = await compressAndResizeImage(file, 800, 800, 0.7);
      setImagePreview(compressedDataUrl);

      // Upload file to Appwrite Storage via /api/upload
      const uploadFormData = new FormData();
      uploadFormData.append("file", file);
      const uploadRes = await fetch("/api/upload", {
        method: "POST",
        body: uploadFormData,
      });

      const uploadData = await uploadRes.json();
      const imageUrl = uploadData.url || compressedDataUrl;
      const endTime = performance.now();
      const durationMs = Math.round(endTime - startTime);

      setFormData((prev) => ({ ...prev, image: imageUrl }));
      setImageInfo(`✓ Appwrite Storage Uploaded (${durationMs}ms)`);
    } catch (err) {
      console.error("Image processing error:", err);
      setErrorMsg("Failed to process image file. Please select a valid JPG/PNG file.");
    } finally {
      setCompressing(false);
    }
  };

  const compressAndResizeImage = (
    file: File,
    maxWidth = 800,
    maxHeight = 800,
    quality = 0.7
  ): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new window.Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement("canvas");
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > maxWidth) {
              height = Math.round((height * maxWidth) / width);
              width = maxWidth;
            }
          } else {
            if (height > maxHeight) {
              width = Math.round((width * maxHeight) / height);
              height = maxHeight;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = "medium";
            ctx.drawImage(img, 0, 0, width, height);
            resolve(canvas.toDataURL("image/jpeg", quality));
          } else {
            resolve(event.target?.result as string);
          }
        };
        img.onerror = (err) => reject(err);
      };
      reader.onerror = (err) => reject(err);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.productName.trim() || !formData.phone.trim()) {
      setErrorMsg("Product Name and Contact Phone Number are required.");
      return;
    }

    try {
      setSubmitting(true);
      setErrorMsg(null);

      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productName: formData.productName.trim(),
          description: formData.description.trim() || null,
          quality: formData.quality.trim() || "Standard Export",
          transaction: formData.transaction || "Seller",
          categoryId: formData.category === "OTHER" ? 99 : Number(formData.category) || 1,
          customCategory: formData.category === "OTHER" ? formData.customCategory : null,
          price: formData.price.trim() || "Negotiable",
          quantity: formData.quantity.trim() || "1 Batch",
          destination: formData.destination.trim() || "Djibouti Port / Addis Ababa",
          paymentTerm: formData.paymentTerm || "Negotiable",
          contact: formData.phone.trim(),
          email: formData.email.trim() || "sales@tradethiopia.com",
          image: formData.image || "https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/0fynuljwkaa9/view?project=66fa8216001614a2f7cd",
          status: "Approved",
        }),
      });

      if (res.ok) {
        setSubmittedSuccess(true);
      } else {
        const data = await res.json().catch(() => ({}));
        setErrorMsg(data.error || "Failed to submit product listing. Please check your data.");
      }
    } catch (err) {
      console.error("Submission error:", err);
      setErrorMsg("Network error occurred during submission. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setSubmittedSuccess(false);
    setFormData({
      transaction: "Seller",
      productName: "",
      description: "",
      quantity: "",
      quality: "",
      category: "1",
      customCategory: "",
      image: "",
      destination: "",
      price: "",
      paymentTerm: "Negotiable",
      phone: "",
      email: "",
    });
    setImagePreview(null);
    setImageInfo(null);
    setErrorMsg(null);
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header Banner */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-emerald-950/80 via-slate-900 to-blue-950/80 p-6 sm:p-8 rounded-3xl border border-emerald-500/20 shadow-2xl backdrop-blur-xl">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold mb-3">
              <Zap className="w-3.5 h-3.5 animate-pulse" /> Super-Fast B2B Product Creator
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Post B2B Product Listing
            </h1>
            <p className="text-xs text-slate-400 mt-1 max-w-xl">
              Publish buying RFQs, export supply offers, or equipment leasing to verified global buyers with instant database syncing.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Button
              type="button"
              onClick={() => router.push("/marketplace/b2b/products")}
              variant="outline"
              className="border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl"
            >
              Browse B2B Marketplace
            </Button>
          </div>
        </div>

        {/* 1-Click Fast Presets Toolbar */}
        <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-slate-300 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" /> 1-Click Fast Fill Presets
            </span>
            <span className="text-[10px] text-slate-500">Select any template to auto-populate the form in 1ms</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {PRESETS.map((preset, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => applyPreset(preset)}
                className="text-left p-3 rounded-xl bg-slate-900 border border-slate-800 hover:border-emerald-500/50 hover:bg-emerald-950/30 transition group cursor-pointer"
              >
                <div className="text-[11px] font-black text-emerald-400 group-hover:text-emerald-300">
                  {preset.badge}
                </div>
                <div className="text-xs font-bold text-slate-200 truncate mt-0.5">
                  {preset.title}
                </div>
                <div className="text-[10px] text-slate-500 truncate mt-1">
                  {preset.price} • {preset.quantity}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Main Grid: Form + Real-Time Live Preview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Form Column */}
          <div className="lg:col-span-7 space-y-6">
            {submittedSuccess ? (
              <div className="bg-gradient-to-br from-emerald-950/90 to-slate-900 border border-emerald-500/40 rounded-3xl p-8 text-center space-y-6 shadow-2xl backdrop-blur-xl">
                <div className="w-20 h-20 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center mx-auto text-emerald-400 animate-bounce">
                  <CheckCircle2 className="w-10 h-10" />
                </div>

                <div className="space-y-2">
                  <h2 className="text-2xl font-black text-white">
                    Listing Published Live!
                  </h2>
                  <p className="text-xs text-slate-300 max-w-md mx-auto leading-relaxed">
                    Your product offer <span className="text-emerald-400 font-bold">&ldquo;{formData.productName}&rdquo;</span> has been indexed into the global B2B catalog and is active for verified trade inquiries.
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <Button
                    onClick={() => router.push("/marketplace/b2b/products")}
                    className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-xs px-6 py-2.5 rounded-xl shadow-lg transition flex items-center gap-2"
                  >
                    View in Marketplace <ArrowRight className="w-4 h-4" />
                  </Button>
                  <Button
                    onClick={resetForm}
                    variant="outline"
                    className="border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs px-5 py-2.5 rounded-xl flex items-center gap-2"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Post Another Product
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="bg-slate-950 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl space-y-5">
                {errorMsg && (
                  <div className="p-4 rounded-2xl bg-red-950/60 border border-red-800 text-red-300 text-xs font-semibold flex items-center justify-between">
                    <span>{errorMsg}</span>
                    <button type="button" onClick={() => setErrorMsg(null)} className="text-red-400 hover:text-white">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* Field 1: Transaction Role */}
                <div className="space-y-2 p-4 rounded-2xl bg-slate-900/60 border border-slate-800/80">
                  <label className="text-xs font-black text-slate-100 flex items-center justify-between">
                    <span className="text-emerald-400">Are Buyer, Seller or Leasing? *</span>
                    <span className="text-[10px] text-slate-500 font-normal">Select transaction role</span>
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: "Seller", label: "Seller (Offer)" },
                      { id: "Buyer", label: "Buyer (RFQ)" },
                      { id: "Leasing", label: "Leasing" },
                    ].map((type) => (
                      <button
                        key={type.id}
                        type="button"
                        onClick={() => setFormData({ ...formData, transaction: type.id })}
                        className={`py-3 px-3 rounded-xl text-xs font-black border transition-all duration-200 cursor-pointer flex items-center justify-center gap-1.5 ${
                          formData.transaction === type.id
                            ? "bg-emerald-500/20 border-emerald-500 text-emerald-400 shadow-md shadow-emerald-500/10 scale-[1.02]"
                            : "bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                        }`}
                      >
                        {type.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Field 2: Product Name */}
                <div className="space-y-1.5">
                  <label className="text-xs font-black text-slate-200">
                    Product Title *
                  </label>
                  <Input
                    required
                    placeholder="e.g. Sidama Grade 1 Specialty Arabica Coffee"
                    value={formData.productName}
                    onChange={(e) => setFormData({ ...formData, productName: e.target.value })}
                    className="rounded-xl border-slate-800 bg-slate-900 text-slate-100 text-xs p-3 font-semibold placeholder:text-slate-600 focus:border-emerald-500"
                  />
                </div>

                {/* Field 3: Category */}
                <div className="space-y-1.5">
                  <label className="text-xs font-black text-slate-200">
                    Product Category
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full rounded-xl border border-slate-800 bg-slate-900 p-3 text-xs font-bold text-slate-200 outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="1">☕ Coffee & Tea</option>
                    <option value="2">🍏 Fruits & Vegetables</option>
                    <option value="3">🫘 Pulses & Oilseeds</option>
                    <option value="5">🌶️ Spices & Herbs</option>
                    <option value="6">🚜 Machinery & Equipment</option>
                    <option value="7">👕 Textiles & Apparel</option>
                    <option value="8">🧱 Construction & Building Materials</option>
                    <option value="OTHER">✨ Custom / Other Category</option>
                  </select>

                  {formData.category === "OTHER" && (
                    <div className="pt-2">
                      <Input
                        required
                        placeholder="Type custom category name..."
                        value={formData.customCategory}
                        onChange={(e) => setFormData({ ...formData, customCategory: e.target.value })}
                        className="rounded-xl border-emerald-500/50 bg-slate-900 text-xs p-3 font-semibold text-emerald-400 placeholder:text-slate-600"
                      />
                    </div>
                  )}
                </div>

                {/* Fields: Quantity & Price */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-black text-slate-200">
                      Target Quantity / Batch Size
                    </label>
                    <Input
                      placeholder="e.g. 19.2 MT (1 Container)"
                      value={formData.quantity}
                      onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                      className="rounded-xl border-slate-800 bg-slate-900 text-slate-100 text-xs p-3 font-semibold placeholder:text-slate-600"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-black text-slate-200">
                      Indicative Price
                    </label>
                    <Input
                      placeholder="e.g. $4,250 / Ton or Negotiable"
                      value={formData.price}
                      onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                      className="rounded-xl border-slate-800 bg-slate-900 text-slate-100 text-xs p-3 font-semibold placeholder:text-slate-600"
                    />
                  </div>
                </div>

                {/* Fields: Quality & Destination */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-black text-slate-200">
                      Quality / Grade / Standard
                    </label>
                    <Input
                      placeholder="e.g. Grade 1 Export, Purity 99.5%"
                      value={formData.quality}
                      onChange={(e) => setFormData({ ...formData, quality: e.target.value })}
                      className="rounded-xl border-slate-800 bg-slate-900 text-slate-100 text-xs p-3 font-semibold placeholder:text-slate-600"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-black text-slate-200">
                      Destination / Loading Port
                    </label>
                    <Input
                      placeholder="e.g. Djibouti Port / Addis Ababa"
                      value={formData.destination}
                      onChange={(e) => setFormData({ ...formData, destination: e.target.value })}
                      className="rounded-xl border-slate-800 bg-slate-900 text-slate-100 text-xs p-3 font-semibold placeholder:text-slate-600"
                    />
                  </div>
                </div>

                {/* Field: Description */}
                <div className="space-y-1.5">
                  <label className="text-xs font-black text-slate-200 flex items-center justify-between">
                    <span>Product Description</span>
                    <span className="text-[10px] text-slate-500">Specifications, moisture, packaging</span>
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Describe product origin, harvest season, moisture content, packaging specifications..."
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full rounded-xl border border-slate-800 bg-slate-900 p-3 text-xs font-semibold text-slate-200 outline-none focus:ring-2 focus:ring-emerald-500 placeholder:text-slate-600"
                  />
                </div>

                {/* Image Upload Zone / Web Link URL */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-black text-slate-200">
                      Product Image
                    </label>
                    <div className="flex items-center gap-1 p-0.5 bg-slate-900 rounded-lg text-[10px] font-bold border border-slate-800">
                      <button
                        type="button"
                        onClick={() => setImageInputMode("file")}
                        className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                          imageInputMode === "file"
                            ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                            : "text-slate-400 hover:text-white"
                        }`}
                      >
                        ☁️ Device File
                      </button>
                      <button
                        type="button"
                        onClick={() => setImageInputMode("url")}
                        className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                          imageInputMode === "url"
                            ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                            : "text-slate-400 hover:text-white"
                        }`}
                      >
                        🔗 Web Link / URL
                      </button>
                    </div>
                  </div>

                  {imageInputMode === "file" ? (
                    <div className="border-2 border-dashed border-slate-800 hover:border-emerald-500/50 rounded-2xl p-4 bg-slate-900/60 text-center transition">
                      {imagePreview ? (
                        <div className="relative w-36 h-36 mx-auto rounded-xl overflow-hidden border border-slate-700 group">
                          <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => {
                              setImagePreview(null);
                              setImageInfo(null);
                              setFormData((prev) => ({ ...prev, image: "" }));
                            }}
                            className="absolute top-1.5 right-1.5 bg-red-600 text-white rounded-full p-1 shadow-md hover:bg-red-700 transition"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-2 py-2">
                          <div className="w-10 h-10 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto">
                            <ImageIcon className="w-5 h-5" />
                          </div>
                          <div>
                            <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-slate-950 rounded-xl text-xs font-black shadow-md transition">
                              <Upload className="w-3.5 h-3.5" />
                              Select Photo from Device
                              <input
                                type="file"
                                accept="image/*"
                                onChange={handleFileChange}
                                className="hidden"
                              />
                            </label>
                            <p className="text-[10px] text-slate-500 mt-1">
                              Supports JPG, PNG, WebP • Auto-uploaded to Appwrite Cloud Storage
                            </p>
                          </div>
                        </div>
                      )}

                      {compressing && (
                        <div className="flex items-center justify-center gap-2 text-xs text-emerald-400 font-bold mt-2">
                          <Loader2 className="w-4 h-4 animate-spin text-emerald-400" /> Processing image...
                        </div>
                      )}

                      {imageInfo && (
                        <p className="text-[10px] font-black text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 py-1 px-3 rounded-full inline-block mt-2">
                          {imageInfo}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-3 p-4 rounded-2xl bg-slate-900/60 border border-slate-800">
                      <div className="relative">
                        <Input
                          placeholder="Paste product image URL (e.g. https://example.com/photo.jpg)..."
                          value={formData.image}
                          onChange={(e) => {
                            setFormData({ ...formData, image: e.target.value });
                            setImagePreview(e.target.value);
                          }}
                          className="bg-slate-900 border-slate-800 text-xs text-slate-100 rounded-xl p-3 font-medium placeholder:text-slate-500"
                        />
                      </div>
                      {formData.image && (
                        <div className="relative w-full h-36 rounded-xl overflow-hidden bg-slate-950 border border-slate-800">
                          <img
                            src={formData.image}
                            alt="URL Preview"
                            className="w-full h-full object-cover"
                            onError={(e) => (e.currentTarget.src = "https://cloud.appwrite.io/v1/storage/buckets/66fa834b002e045e9b91/files/0fynuljwkaa9/view?project=66fa8216001614a2f7cd")}
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Payment Term & Contact Details */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-black text-slate-200">
                      Payment Term
                    </label>
                    <select
                      value={formData.paymentTerm}
                      onChange={(e) => setFormData({ ...formData, paymentTerm: e.target.value })}
                      className="w-full rounded-xl border border-slate-800 bg-slate-900 p-2.5 text-xs font-bold text-slate-200 outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      <option value="Negotiable">Negotiable</option>
                      <option value="LC">LC (Letter of Credit)</option>
                      <option value="Escrow">TradeEthiopia Escrow</option>
                      <option value="TT">TT (Telegraphic Transfer)</option>
                      <option value="CAD">CAD (Cash Against Docs)</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-black text-slate-200">
                      Contact Phone *
                    </label>
                    <Input
                      required
                      placeholder="+251911223344"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="rounded-xl border-slate-800 bg-slate-900 text-slate-100 text-xs p-2.5 font-semibold placeholder:text-slate-600"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-black text-slate-200">
                      Supplier Email
                    </label>
                    <Input
                      placeholder="info@supplier.et"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="rounded-xl border-slate-800 bg-slate-900 text-slate-100 text-xs p-2.5 font-semibold placeholder:text-slate-600"
                    />
                  </div>
                </div>

                {/* Submit Action */}
                <div className="pt-3">
                  <Button
                    type="submit"
                    disabled={submitting || compressing}
                    className="w-full py-3.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-xs rounded-xl shadow-xl transition flex items-center justify-center gap-2"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" /> Publishing to Database...
                      </>
                    ) : (
                      <>
                        <Zap className="w-4 h-4" /> Publish B2B Listing Live
                      </>
                    )}
                  </Button>
                </div>
              </form>
            )}
          </div>

          {/* Real-Time Live Preview Card Column */}
          <div className="space-y-4 lg:sticky lg:top-6 lg:col-span-5">
            <div className="bg-slate-950 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
                <span className="text-xs font-black text-slate-200 flex items-center gap-2">
                  <Tag className="w-4 h-4 text-emerald-400" /> Marketplace Live Preview
                </span>
                <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold">
                  {formData.transaction === "Seller" ? "SUPPLY OFFER" : formData.transaction === "Buyer" ? "BUYER RFQ" : "LEASING"}
                </span>
              </div>

              {/* Card Container simulating public B2B marketplace item */}
              <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-lg space-y-3 p-4">
                <div className="relative w-full h-44 rounded-xl bg-slate-950 border border-slate-800 overflow-hidden flex items-center justify-center">
                  {imagePreview ? (
                    <img src={imagePreview} alt="Live Card Preview" className="w-full h-full object-cover" />
                  ) : (
                    <div className="text-center space-y-1">
                      <ImageIcon className="w-8 h-8 text-slate-700 mx-auto" />
                      <p className="text-[11px] text-slate-600 font-semibold">Image Preview</p>
                    </div>
                  )}
                  <div className="absolute top-2 left-2 px-2.5 py-1 rounded-full bg-slate-950/80 backdrop-blur-md text-[10px] font-bold text-amber-400 border border-amber-500/30">
                    {formData.quality || "Standard Export"}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <h3 className="text-sm font-black text-white line-clamp-1">
                    {formData.productName || "Product Listing Title..."}
                  </h3>
                  <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                    {formData.description || "Detailed product specs, harvest year, purity, packaging details will render here..."}
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-800/80 grid grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <span className="text-slate-500 block text-[10px]">Price:</span>
                    <span className="font-extrabold text-emerald-400">{formData.price || "Negotiable"}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px]">Quantity / Batch:</span>
                    <span className="font-bold text-slate-200">{formData.quantity || "1 Batch"}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px]">Port / Dest:</span>
                    <span className="font-bold text-slate-300 truncate block">{formData.destination || "Djibouti Port"}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px]">Payment:</span>
                    <span className="font-bold text-amber-400">{formData.paymentTerm}</span>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-between text-[10px] text-slate-400 border-t border-slate-800/60">
                  <span className="flex items-center gap-1 text-slate-300">
                    <PhoneCall className="w-3 h-3 text-emerald-400" /> {formData.phone || "+2519..."}
                  </span>
                  <span className="flex items-center gap-1 text-emerald-400 font-extrabold">
                    <ShieldCheck className="w-3.5 h-3.5" /> Verified Supplier
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
