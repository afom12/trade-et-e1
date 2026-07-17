"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShoppingCart, Building2, ArrowRight, Loader2, Sparkles, ShieldCheck } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function RoleSelector() {
  const router = useRouter();
  const [selectedRole, setSelectedRole] = useState<"BUYER" | "SUPPLIER" | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleRoleSelect(role: "BUYER" | "SUPPLIER") {
    setSelectedRole(role);
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/user/select-role", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "Failed to save track choice.");
      }

      // Success! Redirect user to the corresponding track
      if (role === "BUYER") {
        router.push("/");
        router.refresh();
      } else {
        // Suppliers need to configure a company next
        router.refresh();
      }
    } catch (err: any) {
      setError(err.message ?? "An error occurred while saving your choice.");
      setLoading(false);
    }
  }

  return (
    <div className="flex w-full flex-col items-center justify-center py-10 px-4 md:px-8">
      <div className="w-full max-w-4xl space-y-8 text-center">
        
        {/* Header */}
        <div className="space-y-3">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400">
            <Sparkles className="h-5 w-5 animate-pulse" />
          </div>
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#16a34a]">
            Account Setup
          </p>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl text-slate-900 dark:text-white">
            Choose Your Track
          </h1>
          <p className="mx-auto max-w-md text-sm text-slate-500 dark:text-gray-400">
            Select how you would like to operate on the TradeEthiopia platform. You can update this later in settings.
          </p>
        </div>

        {/* Cards Layout */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 text-left">
          
          {/* Card 1: BUYER */}
          <Card
            className={`relative overflow-hidden cursor-pointer border rounded-3xl transition-all duration-300 ${
              selectedRole === "BUYER"
                ? "border-[#16a34a] bg-[#16a34a]/[0.02] shadow-lg shadow-[#16a34a]/5 dark:border-emerald-500"
                : "border-slate-200 bg-white hover:border-slate-300 dark:border-white/10 dark:bg-[#101524] dark:hover:border-white/20"
            }`}
            onClick={() => !loading && handleRoleSelect("BUYER")}
          >
            <CardHeader className="p-8">
              <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400">
                <ShoppingCart className="h-7 w-7" />
              </div>
              <CardTitle className="text-2xl font-bold">Individual Customer</CardTitle>
              <CardDescription className="text-slate-500 dark:text-gray-400 mt-2 text-sm leading-relaxed">
                Browse our retail catalog, purchase high-quality local goods, and manage your private shopping cart securely.
              </CardDescription>
            </CardHeader>
            <CardContent className="px-8 pb-8">
              <ul className="space-y-3.5 mb-8 text-sm text-slate-600 dark:text-gray-300">
                <li className="flex items-center gap-2.5">
                  <ShieldCheck className="h-4 w-4 text-[#16a34a]" />
                  <span>Browse B2C catalogs instantly</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <ShieldCheck className="h-4 w-4 text-[#16a34a]" />
                  <span>Escrow protected checkouts</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <ShieldCheck className="h-4 w-4 text-[#16a34a]" />
                  <span>Real-time delivery tracking</span>
                </li>
              </ul>
              
              <Button
                disabled={loading}
                className={`w-full h-11 rounded-xl font-bold flex items-center justify-center gap-2 transition-all ${
                  selectedRole === "BUYER" && loading
                    ? "bg-[#16a34a]/20 text-[#16a34a] border border-[#16a34a]/20"
                    : "bg-[#16a34a] hover:bg-[#15803d] text-white"
                }`}
              >
                {selectedRole === "BUYER" && loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Setting Up...
                  </>
                ) : (
                  <>
                    Get Started
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Card 2: SUPPLIER */}
          <Card
            className={`relative overflow-hidden cursor-pointer border rounded-3xl transition-all duration-300 ${
              selectedRole === "SUPPLIER"
                ? "border-amber-500 bg-amber-500/[0.02] shadow-lg shadow-amber-500/5"
                : "border-slate-200 bg-white hover:border-slate-300 dark:border-white/10 dark:bg-[#101524] dark:hover:border-white/20"
            }`}
            onClick={() => !loading && handleRoleSelect("SUPPLIER")}
          >
            <CardHeader className="p-8">
              <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400">
                <Building2 className="h-7 w-7" />
              </div>
              <CardTitle className="text-2xl font-bold">Register Business</CardTitle>
              <CardDescription className="text-slate-500 dark:text-gray-400 mt-2 text-sm leading-relaxed">
                Open a digital store, list bulk B2B products, apply for escrow verifications, and export your trade across borders.
              </CardDescription>
            </CardHeader>
            <CardContent className="px-8 pb-8">
              <ul className="space-y-3.5 mb-8 text-sm text-slate-600 dark:text-gray-300">
                <li className="flex items-center gap-2.5">
                  <ShieldCheck className="h-4 w-4 text-amber-500" />
                  <span>Onboard local & export companies</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <ShieldCheck className="h-4 w-4 text-amber-500" />
                  <span>List verified products & B2B deals</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <ShieldCheck className="h-4 w-4 text-amber-500" />
                  <span>Integrate direct logistics workflows</span>
                </li>
              </ul>
              
              <Button
                disabled={loading}
                className={`w-full h-11 rounded-xl font-bold flex items-center justify-center gap-2 transition-all ${
                  selectedRole === "SUPPLIER" && loading
                    ? "bg-amber-500/20 text-amber-600 border border-amber-500/20"
                    : "bg-amber-500 hover:bg-amber-600 text-white"
                }`}
              >
                {selectedRole === "SUPPLIER" && loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Setting Up...
                  </>
                ) : (
                  <>
                    Register Business
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

        </div>

        {error && (
          <div className="mx-auto max-w-md rounded-2xl bg-red-500/10 border border-red-500/20 text-red-500 p-4 text-sm font-semibold leading-relaxed">
            {error}
          </div>
        )}

      </div>
    </div>
  );
}
