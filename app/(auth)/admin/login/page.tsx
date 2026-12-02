"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import {
  ShieldCheck,
  Lock,
  Mail,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Eye,
  EyeOff,
  ArrowLeft,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";

async function verifyAdminAccess() {
  const response = await fetch("/api/admin/session", { cache: "no-store" });
  return response.ok;
}

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedCallback = searchParams?.get("callbackUrl");
  const callbackUrl =
    requestedCallback?.startsWith("/") && !requestedCallback.startsWith("//")
      ? requestedCallback
      : "/dashboard/products";

  const { data: session, isPending } = authClient.useSession();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // The server is authoritative, including environment-authorized admin IDs.
  useEffect(() => {
    if (!session || isPending) return;

    let cancelled = false;
    void verifyAdminAccess().then((authorized) => {
      if (!cancelled && authorized) router.replace(callbackUrl);
    });
    return () => {
      cancelled = true;
    };
  }, [session, isPending, router, callbackUrl]);

  const handleAdminSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const { error: authErr } = await authClient.signIn.email({ email, password });

      if (authErr) {
        setError(authErr.message ?? "Invalid administrative credentials.");
        setLoading(false);
        return;
      }

      if (!(await verifyAdminAccess())) {
        await authClient.signOut();
        setError("Access Denied: this account does not have administrative privileges.");
        setLoading(false);
        return;
      }

      setSuccess("Administrative session authorized. Opening dashboard...");
      router.replace(callbackUrl);
    } catch (err) {
      console.error("Admin sign in error:", err);
      setError("An unexpected error occurred during authentication.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-violet-50 via-white to-indigo-50 text-slate-800 flex items-center justify-center p-4 sm:p-6 lg:p-10 font-sans relative overflow-hidden">
      {/* Background Ambient Glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-violet-300/25 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-[400px] h-[400px] bg-indigo-300/25 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute -top-10 -left-10 w-[300px] h-[300px] bg-amber-200/20 rounded-full blur-[100px] pointer-events-none" />

      {/* Main Container */}
      <div className="relative z-10 w-full max-w-md bg-white/90 border border-violet-100 rounded-3xl p-6 sm:p-8 shadow-2xl shadow-violet-200/40 backdrop-blur-xl space-y-6">
        {/* Back Link */}
        <div className="flex items-center justify-between border-b border-slate-200/80 pb-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-extrabold text-slate-500 hover:text-violet-700 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Main Platform
          </Link>
          <span className="px-2.5 py-0.5 rounded-full bg-violet-100 border border-violet-200 text-violet-700 text-[10px] font-black uppercase tracking-widest flex items-center gap-1">
            <ShieldCheck className="w-3 h-3" /> Secure Portal
          </span>
        </div>

        {/* Portal Header */}
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center mx-auto text-white shadow-lg shadow-violet-300/50">
            <KeyRound className="w-7 h-7" />
          </div>

          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            TradeEthiopia Backoffice
          </h1>
          <p className="text-xs text-slate-500">
            Administrative Authentication Portal & System Moderation Gateway
          </p>
        </div>

        {/* Admin Login Form */}
        <form onSubmit={handleAdminSignIn} className="space-y-4">
          {error && (
            <Alert variant="destructive" className="rounded-xl border-red-200 bg-red-50 text-red-700 text-xs">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {success && (
            <Alert className="rounded-xl border-emerald-200 bg-emerald-50 text-emerald-700 text-xs">
              <CheckCircle2 className="h-4 w-4" />
              <AlertDescription>{success}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="admin-email" className="text-xs font-bold text-slate-600">
              Admin Email Address
            </Label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                id="admin-email"
                type="email"
                required
                autoComplete="username"
                placeholder="admin@tradethiopia.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="pl-10 bg-white border-slate-200 text-xs text-slate-900 rounded-xl p-3 font-semibold placeholder:text-slate-400 focus-visible:border-violet-500 focus-visible:ring-violet-500/20"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="admin-password" className="text-xs font-bold text-slate-600">
              Admin Password
            </Label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                id="admin-password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pl-10 pr-10 bg-white border-slate-200 text-xs text-slate-900 rounded-xl p-3 font-semibold placeholder:text-slate-400 focus-visible:border-violet-500 focus-visible:ring-violet-500/20"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-violet-700"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="pt-2">
            <Button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-black text-xs rounded-xl shadow-lg shadow-violet-300/50 transition flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Authorizing Session...
                </>
              ) : (
                <>
                  Authenticate & Open Dashboard <ArrowRight className="w-4 h-4" />
                </>
              )}
            </Button>
          </div>
        </form>

        {/* Footer Security Notice */}
        <div className="border-t border-slate-200/80 pt-4 text-center space-y-1">
          <p className="text-[10px] text-slate-500 font-semibold flex items-center justify-center gap-1">
            <ShieldCheck className="w-3 h-3 text-violet-600" /> 256-Bit Encrypted Administrative Session
          </p>
          <p className="text-[10px] text-slate-400">
            Standard customer or seller account?{" "}
            <Link href="/sign-in" className="text-violet-700 hover:underline font-bold">
              Go to Public Portal
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gradient-to-br from-violet-50 via-white to-indigo-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-violet-600" />
      </div>
    }>
      <AdminLoginForm />
    </Suspense>
  );
}
