"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import {
  Sparkles,
  Plus,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
  Play,
  CheckCircle2,
  RefreshCw,
  Video,
  Upload,
  ExternalLink,
  Layers,
  ArrowUp,
  ArrowDown,
  X,
  Save,
  Film,
  Zap,
  Info,
  SlidersHorizontal,
  Headphones,
  Globe,
  Award,
  TrendingUp,
  BookOpen,
  Cpu,
  Clock,
  Zap as PowerIcon,
  ShieldCheck,
  Copy,
} from "lucide-react";
import { toast } from "@/hooks/use-toast";

interface FeatureItem {
  icon: string;
  label: string;
}

interface SpecItem {
  icon: string;
  label: string;
  sub: string;
}

interface PromoShowcase {
  id: string;
  badge: string;
  badgeBg: string;
  title: string;
  highlightText: string;
  subtitle: string;
  image: string;
  videoUrl: string;
  shortNavTitle: string;
  priceTag: string | null;
  priceSub: string | null;
  ctaText: string;
  ctaHref: string;
  featuresJson?: FeatureItem[];
  specsJson?: SpecItem[];
  isFeatured: boolean;
  displayOrder: number;
}

const BADGE_PRESETS = [
  { name: "Emerald Green", value: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" },
  { name: "Blue Ocean", value: "bg-blue-500/20 text-blue-300 border-blue-500/30" },
  { name: "Amber Gold", value: "bg-amber-500/20 text-amber-300 border-amber-500/30" },
  { name: "Purple Royalty", value: "bg-purple-500/20 text-purple-300 border-purple-500/30" },
  { name: "Teal Modern", value: "bg-teal-500/20 text-teal-300 border-teal-500/30" },
];

const AVAILABLE_ICONS = [
  "ShieldCheck",
  "SlidersHorizontal",
  "Zap",
  "Headphones",
  "Globe",
  "Award",
  "CheckCircle2",
  "TrendingUp",
  "BookOpen",
  "Layers",
  "Cpu",
  "Clock",
  "PowerIcon",
];

export default function AdminPromotionsPage() {
  const [promotions, setPromotions] = useState<PromoShowcase[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [activeVideoPreview, setActiveVideoPreview] = useState<string | null>(null);

  // Edit / Create Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPromo, setEditingPromo] = useState<Partial<PromoShowcase> | null>(null);

  useEffect(() => {
    fetchPromotions();
  }, []);

  async function fetchPromotions() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/promotions");
      const contentType = res.headers.get("content-type");
      if (res.ok && contentType && contentType.includes("application/json")) {
        const data = await res.json();
        setPromotions(data.promotions || []);
      } else {
        const text = await res.text().catch(() => "");
        console.warn("Promotions response not JSON:", res.status, text.slice(0, 200));
        toast({ title: "Notice", description: "Unable to load promotions. Please sign in as Admin." });
      }
    } catch (e) {
      console.error(e);
      toast({ title: "Error", description: "Failed to connect to server", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }

  const handleToggleFeatured = async (promo: PromoShowcase) => {
    try {
      const res = await fetch(`/api/admin/promotions/${promo.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isFeatured: !promo.isFeatured }),
      });
      if (res.ok) {
        toast({
          title: promo.isFeatured ? "Disabled on Homepage" : "Featured on Homepage",
          description: `Promotion "${promo.title}" status updated.`,
        });
        fetchPromotions();
      }
    } catch (e) {
      toast({ title: "Error", description: "Failed to update status", variant: "destructive" });
    }
  };

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Are you sure you want to delete "${title}"?`)) return;
    try {
      const res = await fetch(`/api/admin/promotions/${id}`, { method: "DELETE" });
      if (res.ok) {
        toast({ title: "Deleted", description: "Promotion deleted successfully." });
        fetchPromotions();
      }
    } catch (e) {
      toast({ title: "Error", description: "Failed to delete promotion", variant: "destructive" });
    }
  };

  const handleOpenCreateModal = () => {
    setEditingPromo({
      badge: "FEATURED PROMOTION",
      badgeBg: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
      title: "",
      highlightText: "",
      subtitle: "",
      image: "/images/promotions/coffee-roaster-hero.png",
      videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
      shortNavTitle: "",
      priceTag: "",
      priceSub: "",
      ctaText: "Explore More",
      ctaHref: "/marketplace/b2b/products",
      featuresJson: [
        { icon: "ShieldCheck", label: "High Quality Performance" },
        { icon: "Zap", label: "Energy Efficient" },
      ],
      specsJson: [
        { icon: "Layers", label: "500g Capacity", sub: "Per Batch" },
        { icon: "Cpu", label: "3 Min Roasting", sub: "(Sample Based)" },
      ],
      isFeatured: true,
      displayOrder: promotions.length,
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (promo: PromoShowcase) => {
    setEditingPromo({
      ...promo,
      featuresJson: Array.isArray(promo.featuresJson) ? promo.featuresJson : [],
      specsJson: Array.isArray(promo.specsJson) ? promo.specsJson : [],
    });
    setIsModalOpen(true);
  };

  const handleFileUpload = async (file: File, type: "image" | "video") => {
    if (type === "image") setUploadingImage(true);
    else setUploadingVideo(true);

    try {
      let finalUrl = "";

      // For Videos or Files > 2MB, use chunked upload (2MB per chunk) to ensure 0% data loss / truncation
      if (type === "video" || file.size > 2 * 1024 * 1024) {
        const chunkSize = 2 * 1024 * 1024; // 2MB chunk
        const totalChunks = Math.ceil(file.size / chunkSize);
        const uploadId = `up_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

        for (let i = 0; i < totalChunks; i++) {
          const start = i * chunkSize;
          const end = Math.min(file.size, start + chunkSize);
          const chunk = file.slice(start, end);

          const res = await fetch("/api/admin/promotions/upload", {
            method: "POST",
            headers: {
              "Content-Type": file.type || "application/octet-stream",
              "x-chunk-index": String(i),
              "x-total-chunks": String(totalChunks),
              "x-upload-id": uploadId,
              "x-file-name": encodeURIComponent(file.name),
              "x-file-type": file.type || "video/mp4",
            },
            body: chunk,
          });

          if (!res.ok) {
            const err = await res.json().catch(() => null);
            throw new Error(err?.error || `Chunk ${i + 1}/${totalChunks} upload failed`);
          }

          const data = await res.json();
          if (data.completed && data.url) {
            finalUrl = data.url;
          }
        }
      } else {
        const formData = new FormData();
        formData.append("file", file);
        const res = await fetch("/api/admin/promotions/upload", {
          method: "POST",
          body: formData,
        });

        if (!res.ok) {
          const err = await res.json().catch(() => null);
          throw new Error(err?.error || "Upload failed");
        }

        const data = await res.json();
        finalUrl = data.url;
      }

      if (finalUrl) {
        if (type === "image") {
          setEditingPromo((prev) => (prev ? { ...prev, image: finalUrl } : null));
          if (editingPromo?.id) {
            await fetch(`/api/admin/promotions/${editingPromo.id}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ image: finalUrl }),
            });
            fetchPromotions();
          }
          toast({ title: "Poster Image Uploaded", description: "Poster image saved to database." });
        } else {
          setEditingPromo((prev) => (prev ? { ...prev, videoUrl: finalUrl } : null));
          if (editingPromo?.id) {
            await fetch(`/api/admin/promotions/${editingPromo.id}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ videoUrl: finalUrl }),
            });
            fetchPromotions();
          }
          toast({
            title: "Video Uploaded & Saved!",
            description: "Full video uploaded and saved to database with zero truncation.",
          });
        }
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Upload error";
      toast({ title: "Upload Failed", description: msg, variant: "destructive" });
    } finally {
      if (type === "image") setUploadingImage(false);
      else setUploadingVideo(false);
    }
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPromo?.title || !editingPromo?.image || !editingPromo?.videoUrl) {
      toast({ title: "Required Fields Missing", description: "Title, Poster Image, and Video URL are required.", variant: "destructive" });
      return;
    }

    setSaving(true);
    try {
      const isEdit = Boolean(editingPromo.id);
      const url = isEdit ? `/api/admin/promotions/${editingPromo.id}` : "/api/admin/promotions";
      const method = isEdit ? "PATCH" : "POST";

      const payload = {
        ...editingPromo,
        features: editingPromo.featuresJson || [],
        specs: editingPromo.specsJson || [],
      };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        toast({
          title: isEdit ? "Promotion Updated" : "Promotion Created",
          description: "Changes saved successfully.",
        });
        setIsModalOpen(false);
        setEditingPromo(null);
        fetchPromotions();
      } else {
        const data = await res.json();
        toast({ title: "Error", description: data.error || "Save failed", variant: "destructive" });
      }
    } catch (err) {
      toast({ title: "Error", description: "Network error", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  // Helper to add Feature Item
  const addFeatureItem = () => {
    if (!editingPromo) return;
    const current = editingPromo.featuresJson || [];
    setEditingPromo({
      ...editingPromo,
      featuresJson: [...current, { icon: "ShieldCheck", label: "New Feature" }],
    });
  };

  const removeFeatureItem = (index: number) => {
    if (!editingPromo) return;
    const current = [...(editingPromo.featuresJson || [])];
    current.splice(index, 1);
    setEditingPromo({ ...editingPromo, featuresJson: current });
  };

  const updateFeatureItem = (index: number, key: "icon" | "label", val: string) => {
    if (!editingPromo) return;
    const current = [...(editingPromo.featuresJson || [])];
    current[index] = { ...current[index], [key]: val };
    setEditingPromo({ ...editingPromo, featuresJson: current });
  };

  // Helper to add Spec Item
  const addSpecItem = () => {
    if (!editingPromo) return;
    const current = editingPromo.specsJson || [];
    setEditingPromo({
      ...editingPromo,
      specsJson: [...current, { icon: "Layers", label: "Spec Value", sub: "Details" }],
    });
  };

  const removeSpecItem = (index: number) => {
    if (!editingPromo) return;
    const current = [...(editingPromo.specsJson || [])];
    current.splice(index, 1);
    setEditingPromo({ ...editingPromo, specsJson: current });
  };

  const updateSpecItem = (index: number, key: "icon" | "label" | "sub", val: string) => {
    if (!editingPromo) return;
    const current = [...(editingPromo.specsJson || [])];
    current[index] = { ...current[index], [key]: val };
    setEditingPromo({ ...editingPromo, specsJson: current });
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* ── Page Header ── */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <Film className="h-5 w-5" />
            </span>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              Homepage Video & Ad Manager
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Post and manage ultra-fast, high-quality promotional videos and banners on TradeEthiopia.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={fetchPromotions}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300 transition-colors"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh List
          </button>
          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl bg-[#0d7a45] hover:bg-[#0a6237] text-white shadow-sm transition-all cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Post New Video / Ad
          </button>
        </div>
      </div>

      {/* ── Zero-Lag Light Speed Banner ── */}
      <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 text-white text-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xl">
        <div className="flex items-start gap-3">
          <span className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
            <Zap className="h-5 w-5" />
          </span>
          <div className="space-y-1">
            <p className="font-bold text-sm text-emerald-400">Light Speed & Zero-Lag Video Optimization Active</p>
            <p className="text-xs text-slate-300 opacity-90 max-w-3xl">
              Videos feature lazy modal lightboxes with WebP poster images. Videos load 0 bytes on page view and stream only when clicked.
            </p>
            <p className="text-xs text-amber-200 max-w-3xl">
              The active promotion with the lowest display order also controls the compact advertisement beneath Latest Products.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-300 font-mono text-[11px] font-bold border border-emerald-500/30">
            Preload: None (0 Byte Initial Load)
          </span>
        </div>
      </div>

      {/* ── Promotions Showcase Grid ── */}
      {loading ? (
        <div className="p-12 text-center text-slate-400 text-sm">
          <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-emerald-500" />
          Loading promotional showcases...
        </div>
      ) : promotions.length === 0 ? (
        <div className="p-12 text-center rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-800">
          <Film className="h-10 w-10 text-slate-300 mx-auto mb-3" />
          <p className="text-sm font-bold text-slate-700 dark:text-slate-300">No Promotions Configured</p>
          <p className="text-xs text-slate-400 mt-1 mb-4">Click below to create your first promotional video showcase.</p>
          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="px-4 py-2 text-xs font-bold rounded-xl bg-[#0d7a45] text-white"
          >
            + Create Promotion
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {promotions.map((promo) => (
            <div
              key={promo.id}
              className={`rounded-2xl border transition-all overflow-hidden flex flex-col justify-between ${
                promo.isFeatured
                  ? "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm"
                  : "bg-slate-50 dark:bg-slate-950 border-slate-200/60 dark:border-slate-900 opacity-75"
              }`}
            >
              {/* Image & Video Thumbnail Preview */}
              <div className="relative aspect-video bg-slate-950 overflow-hidden group">
                <Image
                  src={promo.image}
                  alt={promo.title}
                  fill
                  className="object-cover group-hover:scale-105 transition-transform duration-300"
                  unoptimized
                />
                <div className="absolute inset-0 bg-slate-950/40 flex items-center justify-center">
                  <button
                    type="button"
                    onClick={() => setActiveVideoPreview(promo.videoUrl)}
                    className="h-12 w-12 rounded-full bg-white/90 text-[#0d7a45] flex items-center justify-center shadow-lg hover:scale-110 transition-transform cursor-pointer"
                  >
                    <Play className="h-6 w-6 fill-current ml-0.5" />
                  </button>
                </div>

                <div className="absolute top-3 left-3">
                  <span className="px-2.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase bg-slate-900/80 text-white backdrop-blur-md">
                    Order #{promo.displayOrder}
                  </span>
                </div>

                <div className="absolute top-3 right-3">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase ${
                      promo.isFeatured
                        ? "bg-emerald-500 text-white shadow-xs"
                        : "bg-slate-700 text-slate-300"
                    }`}
                  >
                    {promo.isFeatured ? "Active on Home" : "Hidden"}
                  </span>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider block mb-1">
                    {promo.badge}
                  </span>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white line-clamp-2">
                    {promo.title} <span className="text-[#0d7a45]">{promo.highlightText}</span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-1">
                    {promo.subtitle}
                  </p>
                </div>

                <div className="space-y-1.5 pt-1">
                  {promo.priceTag && (
                    <div className="text-xs font-bold text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 px-2.5 py-1.5 rounded-lg flex items-center justify-between">
                      <span>Tag / Pricing:</span>
                      <span className="text-[#0d7a45] dark:text-emerald-400 font-extrabold">{promo.priceTag}</span>
                    </div>
                  )}

                  <div className="text-[10.5px] font-medium text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800/80 px-2.5 py-1.5 rounded-lg flex items-center justify-between gap-2 overflow-hidden border border-slate-200/60 dark:border-slate-800">
                    <span className="flex items-center gap-1 shrink-0 font-bold text-slate-700 dark:text-slate-300">
                      <Video className="h-3.5 w-3.5 text-emerald-500" /> Video File:
                    </span>
                    <span className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400 truncate max-w-[150px]" title={promo.videoUrl}>
                      {promo.videoUrl ? promo.videoUrl.split('/').pop() || promo.videoUrl : "No video attached"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Card Actions Footer */}
              <div className="p-3 bg-slate-50 dark:bg-slate-950 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleFeatured(promo)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    promo.isFeatured
                      ? "bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20"
                      : "bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-300"
                  }`}
                >
                  {promo.isFeatured ? (
                    <>
                      <Eye className="h-3.5 w-3.5" /> Visible
                    </>
                  ) : (
                    <>
                      <EyeOff className="h-3.5 w-3.5" /> Hidden
                    </>
                  )}
                </button>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleOpenEditModal(promo)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                    title="Edit Promotion"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(promo.id, promo.title)}
                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950 cursor-pointer"
                    title="Delete Promotion"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── HIGH SPEED CREATE / EDIT MODAL FORM ── */}
      {isModalOpen && editingPromo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/85 backdrop-blur-md overflow-y-auto">
          <div className="relative w-full max-w-4xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-6 flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-4 px-6 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 shrink-0">
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Film className="h-5 w-5 text-emerald-500" />
                {editingPromo.id ? "Edit Promotional Showcase" : "Post New Promotional Video / Ad"}
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveModal} className="p-6 space-y-6 overflow-y-auto flex-1">
              {/* ── LIVE REAL-TIME CARD PREVIEW BOX ── */}
              <div>
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-2">
                  Live Real-Time Card Preview
                </label>
                <div className="relative rounded-xl bg-[#030d1e] border border-slate-800 p-4 sm:p-5 text-white overflow-hidden shadow-xl min-h-[180px] flex flex-col justify-between">
                  <div className="space-y-2 relative z-10 max-w-md">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-bold text-[9px] uppercase tracking-wider border ${editingPromo.badgeBg || "bg-emerald-500/20 text-emerald-400 border-emerald-500/30"}`}>
                      <Sparkles className="h-3 w-3 text-amber-400" />
                      {editingPromo.badge || "FEATURED PROMOTION"}
                    </span>

                    <h3 className="text-base sm:text-lg font-bold text-white leading-tight">
                      {editingPromo.title || "Your Title Headline Goes Here"}{" "}
                      <span className="text-emerald-400">{editingPromo.highlightText || "Keyword"}</span>
                    </h3>

                    <p className="text-xs text-slate-300 line-clamp-2">
                      {editingPromo.subtitle || "Your promotional subtitle description will display here."}
                    </p>
                  </div>

                  {editingPromo.priceTag && (
                    <div className="relative z-10 self-start mt-3 px-3 py-1.5 rounded-lg bg-[#0d7a45] text-white font-bold text-xs">
                      {editingPromo.priceTag} {editingPromo.priceSub && <span className="text-[9px] font-normal opacity-80">({editingPromo.priceSub})</span>}
                    </div>
                  )}
                </div>
              </div>

              {/* ── BADGE STYLE SELECTOR ── */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-2">
                  Select Badge Style Accent *
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  {BADGE_PRESETS.map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => setEditingPromo({ ...editingPromo, badgeBg: preset.value })}
                      className={`px-3 py-1 rounded-full text-xs font-bold border transition-all cursor-pointer ${preset.value} ${
                        editingPromo.badgeBg === preset.value ? "ring-2 ring-emerald-500 scale-105" : "opacity-75 hover:opacity-100"
                      }`}
                    >
                      {preset.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* ── TITLE & SUBTITLE FIELDS ── */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Badge Text *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingPromo.badge || ""}
                    onChange={(e) => setEditingPromo({ ...editingPromo, badge: e.target.value })}
                    placeholder="e.g. FEATURED PROMOTION"
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-medium"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Short Nav Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingPromo.shortNavTitle || ""}
                    onChange={(e) => setEditingPromo({ ...editingPromo, shortNavTitle: e.target.value })}
                    placeholder="e.g. 01. Coffee Roaster"
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Title Headline *
                </label>
                <input
                  type="text"
                  required
                  value={editingPromo.title || ""}
                  onChange={(e) => setEditingPromo({ ...editingPromo, title: e.target.value })}
                  placeholder="e.g. Grow Your Coffee Business with the"
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-medium"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-emerald-600 dark:text-emerald-400 block mb-1">
                  Highlighted Green Title Keyword
                </label>
                <input
                  type="text"
                  value={editingPromo.highlightText || ""}
                  onChange={(e) => setEditingPromo({ ...editingPromo, highlightText: e.target.value })}
                  placeholder="e.g. Right Equipment"
                  className="w-full text-xs p-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/5 font-bold"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Subtitle Description
                </label>
                <textarea
                  rows={2}
                  value={editingPromo.subtitle || ""}
                  onChange={(e) => setEditingPromo({ ...editingPromo, subtitle: e.target.value })}
                  placeholder="e.g. High quality coffee roasting machines for small businesses..."
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-medium"
                />
              </div>

              {/* ── MEDIA FILE UPLOADS (DIRECT FILE UPLOAD OR URL) ── */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-4">
                <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Video className="h-4 w-4 text-emerald-500" />
                  Media Files & Video Uploads
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Poster Image */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                      Poster Image URL *
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        required
                        value={editingPromo.image || ""}
                        onChange={(e) => setEditingPromo({ ...editingPromo, image: e.target.value })}
                        placeholder="/images/promotions/coffee-roaster-hero.png"
                        className="w-full text-xs p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 font-medium"
                      />
                      <label className="px-3 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 text-xs font-bold cursor-pointer shrink-0 flex items-center gap-1">
                        <Upload className="h-3.5 w-3.5" />
                        {uploadingImage ? "..." : "Upload"}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            if (e.target.files?.[0]) handleFileUpload(e.target.files[0], "image");
                          }}
                        />
                      </label>
                    </div>
                  </div>

                  {/* Video URL / File */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                      Video Stream URL (MP4 / WebM) *
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        required
                        value={editingPromo.videoUrl || ""}
                        onChange={(e) => setEditingPromo({ ...editingPromo, videoUrl: e.target.value })}
                        placeholder="https://.../video.mp4 or /uploads/promotions/video.mp4"
                        className="w-full text-xs p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 font-medium"
                      />
                      <label className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer shrink-0 flex items-center gap-1">
                        <Upload className="h-3.5 w-3.5" />
                        {uploadingVideo ? "..." : "Upload Video"}
                        <input
                          type="file"
                          accept="video/*,.mp4,.webm,.mov,.mkv,.avi,.m4v,.3gp,.wmv,.ogv"
                          className="hidden"
                          onChange={(e) => {
                            if (e.target.files?.[0]) handleFileUpload(e.target.files[0], "video");
                          }}
                        />
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              {/* ── PRICING & CTA LINKS ── */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Price Tag / Status Badge
                  </label>
                  <input
                    type="text"
                    value={editingPromo.priceTag || ""}
                    onChange={(e) => setEditingPromo({ ...editingPromo, priceTag: e.target.value })}
                    placeholder="e.g. 527,000 ETB or FREE REGISTRATION"
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-medium"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Price Subtitle / VAT Note
                  </label>
                  <input
                    type="text"
                    value={editingPromo.priceSub || ""}
                    onChange={(e) => setEditingPromo({ ...editingPromo, priceSub: e.target.value })}
                    placeholder="e.g. Including VAT or Limited Visitor Slots"
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    CTA Button Text
                  </label>
                  <input
                    type="text"
                    value={editingPromo.ctaText || ""}
                    onChange={(e) => setEditingPromo({ ...editingPromo, ctaText: e.target.value })}
                    placeholder="e.g. Explore Equipment"
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-medium"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    CTA Target Link URL
                  </label>
                  <input
                    type="text"
                    value={editingPromo.ctaHref || ""}
                    onChange={(e) => setEditingPromo({ ...editingPromo, ctaHref: e.target.value })}
                    placeholder="e.g. /marketplace/b2b/products"
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-medium"
                  />
                </div>
              </div>

              {/* ── DYNAMIC FEATURES EDITOR ── */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Feature Badges List (2x2 Grid)
                  </label>
                  <button
                    type="button"
                    onClick={addFeatureItem}
                    className="text-xs font-bold text-emerald-600 hover:underline flex items-center gap-1"
                  >
                    + Add Feature
                  </button>
                </div>

                <div className="space-y-2">
                  {(editingPromo.featuresJson || []).map((feat, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <select
                        value={feat.icon}
                        onChange={(e) => updateFeatureItem(idx, "icon", e.target.value)}
                        className="text-xs p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-medium"
                      >
                        {AVAILABLE_ICONS.map((ic) => (
                          <option key={ic} value={ic}>
                            {ic}
                          </option>
                        ))}
                      </select>

                      <input
                        type="text"
                        value={feat.label}
                        onChange={(e) => updateFeatureItem(idx, "label", e.target.value)}
                        placeholder="Feature label (e.g. High Quality Performance)"
                        className="flex-1 text-xs p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-medium"
                      />

                      <button
                        type="button"
                        onClick={() => removeFeatureItem(idx)}
                        className="p-1 text-rose-500 hover:bg-rose-50 rounded"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* ── DYNAMIC SPECS EDITOR ── */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Specifications List (Right Glass Box)
                  </label>
                  <button
                    type="button"
                    onClick={addSpecItem}
                    className="text-xs font-bold text-emerald-600 hover:underline flex items-center gap-1"
                  >
                    + Add Spec
                  </button>
                </div>

                <div className="space-y-2">
                  {(editingPromo.specsJson || []).map((sp, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <select
                        value={sp.icon}
                        onChange={(e) => updateSpecItem(idx, "icon", e.target.value)}
                        className="text-xs p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-medium"
                      >
                        {AVAILABLE_ICONS.map((ic) => (
                          <option key={ic} value={ic}>
                            {ic}
                          </option>
                        ))}
                      </select>

                      <input
                        type="text"
                        value={sp.label}
                        onChange={(e) => updateSpecItem(idx, "label", e.target.value)}
                        placeholder="Spec headline (e.g. 500g Capacity)"
                        className="flex-1 text-xs p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-medium"
                      />

                      <input
                        type="text"
                        value={sp.sub}
                        onChange={(e) => updateSpecItem(idx, "sub", e.target.value)}
                        placeholder="Spec sub-label (e.g. Per Batch)"
                        className="w-1/3 text-xs p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-medium"
                      />

                      <button
                        type="button"
                        onClick={() => removeSpecItem(idx)}
                        className="p-1 text-rose-500 hover:bg-rose-50 rounded"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* ── HOMEPAGE VISIBILITY CHECKBOX ── */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <div>
                  <span className="text-xs font-bold text-slate-900 dark:text-white block">
                    Show on Homepage Carousel
                  </span>
                  <span className="text-[10px] text-slate-400">
                    Controls whether this advertisement slide is visible to public visitors.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={editingPromo.isFeatured || false}
                  onChange={(e) => setEditingPromo({ ...editingPromo, isFeatured: e.target.checked })}
                  className="h-5 w-5 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500 cursor-pointer"
                />
              </div>

              {/* Action Buttons */}
              <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100 dark:border-slate-800 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2 text-xs font-bold rounded-xl bg-[#0d7a45] hover:bg-[#0a6237] text-white shadow-sm disabled:opacity-50 cursor-pointer"
                >
                  <Save className="h-4 w-4" />
                  {saving ? "Saving..." : "Save Promotion"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── VIDEO LIGHTBOX PREVIEW MODAL ── */}
      {activeVideoPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
          <div className="relative w-full max-w-3xl bg-slate-900 rounded-2xl overflow-hidden border border-slate-800 shadow-2xl">
            <div className="flex items-center justify-between p-3 px-4 bg-slate-950 text-white">
              <span className="text-xs font-bold">Admin Video Stream Preview</span>
              <button
                type="button"
                onClick={() => setActiveVideoPreview(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="aspect-video bg-black">
              <video key={activeVideoPreview} src={activeVideoPreview} controls autoPlay playsInline preload="auto" className="w-full h-full object-contain">
                <source src={activeVideoPreview} />
              </video>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
