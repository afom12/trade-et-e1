"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Download, Landmark, Loader2, RefreshCw, Search } from "lucide-react";
import { towerInvestmentCategories } from "@/lib/validation/tower-investment";

type Status = "NEW" | "REVIEWING" | "CONTACTED" | "QUALIFIED" | "CLOSED" | "DECLINED";
type Enquiry = { id:string; fullName:string; email:string; phone:string|null; country:string; organization:string; jobTitle:string|null; investmentCategory:string; partnershipPreference:string; investmentCapacity:string; message:string; status:Status; assignedTo:string|null; nextFollowUpAt:string|null; adminNotes:string|null; createdAt:string };
const statuses: Status[] = ["NEW","REVIEWING","CONTACTED","QUALIFIED","CLOSED","DECLINED"];

export default function TowerInvestorsPage() {
  const [items,setItems]=useState<Enquiry[]>([]), [counts,setCounts]=useState<Record<string,number>>({}), [loading,setLoading]=useState(true);
  const [status,setStatus]=useState<Status|"ALL">("NEW"), [category,setCategory]=useState(""), [query,setQuery]=useState("");
  const [editing,setEditing]=useState<string|null>(null);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const params = new URLSearchParams();
    if (status !== "ALL") params.set("status", status);
    if (category) params.set("category", category);
    if (query.trim()) params.set("q", query.trim());
    try {
      const response = await fetch(`/api/admin/tower-investors?${params}`);
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(response.status === 401 ? "Your session expired. Sign in again to view enquiries." : data?.error || "Unable to load investor enquiries. Please retry.");
      if (!Array.isArray(data?.enquiries)) throw new Error("Invalid response. Please retry.");
      setItems(data.enquiries);
      setCounts(data.counts ?? {});
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to load investor enquiries. Please retry.");
    } finally {
      setLoading(false);
    }
  }, [status, category, query]);
  useEffect(()=>{const timer=setTimeout(()=>void load(),250);return()=>clearTimeout(timer)},[load]);
  const total=useMemo(()=>Object.values(counts).reduce((a,b)=>a+b,0),[counts]);
  async function update(id:string,data:Partial<Pick<Enquiry,"status"|"assignedTo"|"adminNotes"|"nextFollowUpAt">>) {
    setEditing(id); setError("");
    try {
      const response = await fetch(`/api/admin/tower-investors/${id}`, { method:"PATCH", headers:{"Content-Type":"application/json"}, body:JSON.stringify(data) });
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        throw new Error(result?.error || "Unable to save changes. Please retry.");
      }
      await load();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to save changes."); }
    finally { setEditing(null); }
  }
  function exportCsv(){const cells=(v:unknown)=>`"${String(v??"").replaceAll('"','""')}"`;const keys: (keyof Enquiry)[]=["id","createdAt","status","fullName","email","phone","country","organization","jobTitle","investmentCategory","partnershipPreference","investmentCapacity","message","assignedTo","nextFollowUpAt","adminNotes"];const csv=[keys.join(","),...items.map(x=>keys.map(k=>cells(x[k])).join(","))].join("\n");const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));a.download=`tower-investor-enquiries-${new Date().toISOString().slice(0,10)}.csv`;a.click();URL.revokeObjectURL(a.href);}
  return <div className="min-h-screen bg-slate-50 p-4 text-slate-800 lg:p-6 dark:bg-slate-950 dark:text-slate-100">
    {error && <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}<button onClick={() => void load()} className="ml-3 font-semibold underline">Retry</button></div>}
    <header className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800"><div><h1 className="flex items-center gap-2 text-2xl font-bold text-[#071a35] dark:text-white"><Landmark className="text-[#a77d2e]"/>Tower investor enquiries</h1><p className="mt-1 text-sm text-slate-500">Confidential management queue · {total} total enquiries</p></div><div className="flex gap-2"><button onClick={()=>void load()} className="rounded-lg border bg-white p-2.5"><RefreshCw className={`size-4 ${loading?"animate-spin":""}`}/></button><button onClick={exportCsv} className="flex items-center gap-2 rounded-lg bg-[#071a35] px-4 py-2 text-sm font-semibold text-white"><Download className="size-4"/>Export current view</button></div></header>
    <div className="mt-5 grid gap-3 md:grid-cols-[1fr_220px_180px]"><label className="relative"><Search className="absolute left-3 top-3 size-4 text-slate-400"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search name, email, organization, country" className="w-full rounded-xl border bg-white py-2.5 pl-10 pr-3 text-sm dark:bg-slate-900"/></label><select value={category} onChange={e=>setCategory(e.target.value)} className="rounded-xl border bg-white px-3 text-sm dark:bg-slate-900"><option value="">All categories</option>{towerInvestmentCategories.map(x=><option key={x}>{x}</option>)}</select><select value={status} onChange={e=>setStatus(e.target.value as Status|"ALL")} className="rounded-xl border bg-white px-3 text-sm dark:bg-slate-900"><option value="ALL">All statuses</option>{statuses.map(x=><option key={x} value={x}>{x.replaceAll("_"," ")} ({counts[x]??0})</option>)}</select></div>
    {loading?<div className="flex justify-center py-24"><Loader2 className="animate-spin"/></div>:<div className="mt-5 grid gap-4">{items.map(item=><article key={item.id} className="rounded-2xl border bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"><div className="flex flex-wrap justify-between gap-3"><div><h2 className="font-semibold text-[#071a35] dark:text-white">{item.fullName} · {item.organization}</h2><p className="mt-1 text-xs text-slate-500">{item.email} {item.phone?`· ${item.phone}`:""} · {item.country} · {new Date(item.createdAt).toLocaleString()}</p></div><select value={item.status} disabled={editing===item.id} onChange={e=>void update(item.id,{status:e.target.value as Status})} className="rounded-full border px-3 py-1 text-xs font-semibold"><>{statuses.map(x=><option key={x}>{x}</option>)}</></select></div><div className="mt-4 grid gap-3 text-sm sm:grid-cols-3"><Info label="Category" value={item.investmentCategory}/><Info label="Partnership" value={item.partnershipPreference}/><Info label="Capacity" value={item.investmentCapacity}/></div><p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm leading-6 dark:bg-slate-950">{item.message}</p><div className="mt-4 grid gap-3 sm:grid-cols-3"><Edit label="Assigned to" value={item.assignedTo??""} onSave={v=>update(item.id,{assignedTo:v||null})}/><Edit label="Follow up (ISO date/time)" value={item.nextFollowUpAt??""} onSave={v=>update(item.id,{nextFollowUpAt:v?new Date(v).toISOString():null})}/><Edit label="Internal notes" value={item.adminNotes??""} onSave={v=>update(item.id,{adminNotes:v||null})}/></div></article>)}</div>}
  </div>;
}
function Info({label,value}:{label:string;value:string}){return <div><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{label}</p><p className="mt-1 font-medium">{value}</p></div>}
function Edit({label,value,onSave}:{label:string;value:string;onSave:(v:string)=>void}){const [v,setV]=useState(value);return <label className="text-xs font-semibold text-slate-500">{label}<div className="mt-1 flex gap-1"><input value={v} onChange={e=>setV(e.target.value)} className="min-w-0 flex-1 rounded-lg border px-2 py-2 text-sm font-normal dark:bg-slate-950"/><button onClick={()=>onSave(v)} className="rounded-lg border px-2 text-xs">Save</button></div></label>}
