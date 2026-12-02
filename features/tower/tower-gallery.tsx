"use client";

import Image from "next/image";
import towerImageLoader from "./tower-image-loader";
import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Expand, X } from "lucide-react";

const images = [
  ["13-04-29", "A landmark in the city", "Aerial perspective"],
  ["13-04-55", "An inviting arrival", "Street-level perspective"],
  ["13-04-22", "The tower after dusk", "Evening perspective"],
  ["13-04-35", "Life above the city", "Terraces and public realm"],
  ["13-04-42", "Connected at ground level", "Podium and access"],
  ["13-04-48", "The architectural composition", "Exterior presentation board"],
  ["13-04-10", "Form and detail", "Exterior presentation board"],
  ["13-05-26", "An integrated ecosystem", "Design concept and parking scheme"],
  ["13-05-10", "Designed for tomorrow", "Sustainability concept"],
  ["13-05-05", "The project in context", "Preliminary project information"],
  ["13-04-16", "The complete vision", "Architectural presentation"],
  ["13-04-04", "Project presentation", "Architectural presentation"],
] as const;
const source = (time: string) => `/media/tower/photo_2026-11-10_${time}.jpg`;

export function TowerGallery() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [viewerOpen, setViewerOpen] = useState(false);
  const move = (step: number) => setSelected(index => (index + step + images.length) % images.length);
  return <section id="gallery" className="scroll-mt-36 bg-[#f4f3ef] px-5 py-16 sm:px-8 lg:py-24">
    <div className="mx-auto max-w-7xl">
      <p className="text-xs font-bold uppercase tracking-[.22em] text-[#947239]">The architecture</p>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4"><h2 className="text-3xl font-semibold tracking-tight text-[#071a35] sm:text-5xl">A vision, from every angle.</h2><p className="max-w-sm text-sm leading-6 text-slate-600">Explore the supplied architectural proposal. Select any image for a full-screen view.</p></div>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {images.slice(0, expanded ? images.length : 5).map(([time, title, description], index) => <button key={time} onClick={() => { setSelected(index); setViewerOpen(true); dialog.current?.showModal(); }} className={`group relative overflow-hidden rounded-2xl bg-[#071a35] text-left focus-visible:outline-4 focus-visible:outline-[#c8a45d] ${index === 0 ? "sm:col-span-2 aspect-[16/10] sm:aspect-[2/1]" : "aspect-[4/3]"}`} aria-label={`View ${title}`}>
          <Image loader={towerImageLoader} src={source(time)} alt={description} fill sizes={index === 0 ? "(max-width: 640px) 100vw, (max-width: 1024px) 100vw, (max-width: 1280px) 66vw, 840px" : "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 420px"} className={`${index > 4 ? "object-contain" : "object-cover"} motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:scale-105`} />
          <div className="absolute inset-0 bg-gradient-to-t from-[#030e21]/90 via-transparent to-transparent" />
          <Expand className="absolute right-4 top-4 size-9 rounded-full bg-black/40 p-2 text-white" />
          <div className="absolute inset-x-5 bottom-5 text-white"><p className="text-xs text-white/70">{description}</p><h3 className="mt-1 text-lg font-medium">{title}</h3></div>
        </button>)}
      </div>
      <button onClick={() => setExpanded(!expanded)} className="mx-auto mt-8 flex min-h-12 items-center gap-3 rounded-full border border-[#071a35]/20 px-6 text-sm font-semibold text-[#071a35]">{expanded ? "Show highlights" : `Explore all ${images.length} images`} <ArrowRight className="size-4" /></button>
      <p className="mt-5 text-center text-xs leading-5 text-slate-500">Architectural proposal imagery and figures are preliminary and subject to feasibility and regulatory approval.</p>
    </div>
    <dialog ref={dialog} aria-label="Architectural image viewer" onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }} onKeyDown={e => { if (e.key === "ArrowRight") move(1); if (e.key === "ArrowLeft") move(-1); }} className="fixed inset-0 m-auto h-[100dvh] max-h-none w-screen max-w-none bg-[#030b18]/98 p-4 text-white backdrop:bg-black/90 sm:p-8">
      <div className="flex h-full flex-col gap-4">
        <header className="flex items-center justify-between gap-4"><div><p className="text-xs text-[#d8b66b]">{selected + 1} / {images.length} · Architectural proposal</p><h3 className="mt-1 font-medium">{images[selected][1]}</h3></div><button autoFocus onClick={() => dialog.current?.close()} aria-label="Close image viewer" className="rounded-full border border-white/30 p-3"><X className="size-5" /></button></header>
        <div className="relative min-h-0 flex-1">{viewerOpen && <Image loader={towerImageLoader} src={source(images[selected][0])} alt={images[selected][2]} fill sizes="100vw" className="object-contain" />}</div>
        <footer className="flex items-center justify-between"><button onClick={() => move(-1)} className="flex items-center gap-2 rounded-full border border-white/30 px-4 py-3"><ArrowLeft className="size-4" /> Previous</button><button onClick={() => move(1)} className="flex items-center gap-2 rounded-full border border-white/30 px-4 py-3">Next <ArrowRight className="size-4" /></button></footer>
      </div>
    </dialog>
  </section>;
}
