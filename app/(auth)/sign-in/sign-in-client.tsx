"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { resolvePostAuthRedirect } from "@/lib/post-auth-redirect";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ModeToggle } from "@/components/mode-toggle";
import {
  AlertCircle,
  CheckCircle2,
  Lock,
  Mail,
  ArrowLeft,
  Eye,
  EyeOff,
  ShieldCheck,
  Globe2,
  TrendingUp,
  Rocket,
  Sparkles,
  ChevronDown,
} from "lucide-react";
import Image from "next/image";
import {
  SELLER_COUNTRIES,
  DEFAULT_SELLER_COUNTRY_CODE,
  SELLER_COUNTRY_STORAGE_KEY,
} from "@/lib/seller-country-markets";
import { CountryFlag } from "@/components/country-flag";

type Tab = "signin" | "signup";
type AuthMode = "auth" | "forgot" | "reset";
type ClientResult = { error?: { message?: string | null } | null };

type PasswordResetClient = {
  requestPasswordReset: (input: { email: string; redirectTo?: string }) => Promise<ClientResult>;
  resetPassword: (input: { token: string; newPassword: string }) => Promise<ClientResult>;
};

interface SignInClientProps {
  resetToken?: string | null;
  resetError?: "INVALID_TOKEN" | null;
  passwordReset?: boolean;
}

/* ─────────────────────────────────────────────────────────────────
 * Panel slide configuration — each tab gets its own image,
 * headline, subtitle, accent color, and trust stat styling
 * ───────────────────────────────────────────────────────────────── */
const panelSlides = {
  signin: {
    image: "/images/auth-signin.png",
    label: "Welcome Back",
    headline: <>Trade Smarter,<br />Grow <span className="text-[#f59e0b]">Faster.</span></>,
    subtitle: "Sign in to access your dashboard, manage your listings, and grow your trade network across Africa.",
    accent: "#f59e0b",        // warm amber for sign-in
    gradientFrom: "#0c1a12",  // deep forest tint
  },
  signup: {
    image: "/images/auth-signup.png",
    label: "Start Your Journey",
    headline: <>Your Future<br />Starts <span className="text-[#4ade80]">Here.</span></>,
    subtitle: "Join thousands of verified Ethiopian merchants and global buyers on Africa's most trusted trade platform.",
    accent: "#4ade80",        // fresh green for sign-up
    gradientFrom: "#12200a",  // warm earth tint
  },
};

export default function SignInClient({ resetToken, resetError, passwordReset = false }: SignInClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams?.get("callbackUrl");
  const postAuthRedirect = resolvePostAuthRedirect(callbackUrl);
  const passwordResetClient = authClient as unknown as PasswordResetClient;
  const redirectStarted = useRef(false);

  const { data: session, isPending } = authClient.useSession();
  const [isRedirecting, setIsRedirecting] = useState(false);

  const continueAfterAuthentication = useCallback(() => {
    if (redirectStarted.current) return;
    redirectStarted.current = true;
    setIsRedirecting(true);
    // A document navigation lets the server read the new session cookie and
    // resolve the authorized workspace before dashboard UI renders.
    window.location.replace(postAuthRedirect);
  }, [postAuthRedirect]);

  // The server normally redirects before this client renders. This fallback
  // covers the short cookie/session race immediately after authentication.
  useEffect(() => {
    if (session?.user?.id && !resetToken && !redirectStarted.current) {
      redirectStarted.current = true;
      window.location.replace(postAuthRedirect);
    }
  }, [postAuthRedirect, resetToken, session?.user?.id]);

  // `?tab=signup` opens straight on account creation (e.g. "Create account" links).
  const [tab, setTab] = useState<Tab>(searchParams?.get("tab") === "signup" ? "signup" : "signin");
  const [authMode, setAuthMode] = useState<AuthMode>(resetError ? "forgot" : "auth");
  const [isTransitioning, setIsTransitioning] = useState(false);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [country, setCountry] = useState(DEFAULT_SELLER_COUNTRY_CODE);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [signUpConfirmPassword, setSignUpConfirmPassword] = useState("");
  const [agreeToTerms, setAgreeToTerms] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  const [forgotEmail, setForgotEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showResetPassword, setShowResetPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(
    passwordReset ? "Your password has been updated. You can now sign in." : null,
  );
  // Keep rendering the reset form when an email link is opened in a browser
  // that already has a session. The reset itself revokes existing sessions.
  const showDashboardRedirect = isRedirecting || (Boolean(session?.user?.id) && !resetToken);

  const activeMode: AuthMode = resetToken ? "reset" : authMode;
  const slide = panelSlides[tab];

  /* ─── Cinematic tab switch with 3D transition ─── */
  function switchTab(newTab: Tab) {
    if (newTab === tab || isTransitioning) return;
    setIsTransitioning(true);
    // Start exit animation, then swap content, then enter
    setTimeout(() => {
      setTab(newTab);
      resetFeedback();
      setTimeout(() => setIsTransitioning(false), 350);
    }, 250);
  }

  const resetFeedback = () => {
    setError(null);
    setSuccess(null);
  };

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    resetFeedback();

    if (password !== signUpConfirmPassword) {
      setError("Passwords do not match");
      setLoading(false);
      return;
    }

    if (!agreeToTerms) {
      setError("You must agree to the Terms & Conditions");
      setLoading(false);
      return;
    }

    try {
      localStorage.setItem(SELLER_COUNTRY_STORAGE_KEY, country);
    } catch {
      // storage unavailable
    }

    const { error } = await authClient.signUp.email({
      name: `${firstName} ${lastName}`.trim(),
      email,
      password,
    });

    if (error) {
      setLoading(false);
      setError(error.message ?? "Sign-up failed");
    } else {
      setSuccess("Account created. Taking you back to where you were...");
      redirectStarted.current = true;
      setIsRedirecting(true);
      // Same destination as sign-in: a new account continues what it started.
      window.location.replace(postAuthRedirect);
    }
  }

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    resetFeedback();

    const { error } = await authClient.signIn.email({ email, password });

    if (error) {
      setLoading(false);
      setError(error.message ?? "Sign-in failed");
    } else {
      setSuccess("Signed in. Opening your workspace...");
      continueAfterAuthentication();
    }
  }

  async function handleForgotPassword(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    resetFeedback();

    try {
      const result = await passwordResetClient.requestPasswordReset({
        email: forgotEmail.trim().toLowerCase(),
        redirectTo: `${window.location.origin}/sign-in`,
      });

      if (result.error) {
        setError("We could not send the reset email right now. Please try again shortly.");
      } else {
        setSuccess("If an account exists for that email, we sent a password-reset link. Check your inbox and spam folder.");
      }
    } catch {
      setError("We could not send the reset email right now. Please try again shortly.");
    }

    setLoading(false);
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    resetFeedback();

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      setLoading(false);
      return;
    }

    if (newPassword.length < 8 || newPassword.length > 128) {
      setError("Password must be between 8 and 128 characters.");
      setLoading(false);
      return;
    }

    try {
      if (!resetToken) {
        setError("Invalid or missing reset token.");
        setLoading(false);
        return;
      }

      const result = await passwordResetClient.resetPassword({
        token: resetToken,
        newPassword,
      });

      if (result.error) {
        setError("This reset link is invalid or has expired. Request a new link to continue.");
      } else {
        setSuccess("Password updated. Taking you to sign in...");
        setNewPassword("");
        setConfirmPassword("");
        router.replace("/sign-in?passwordReset=success");
      }
    } catch {
      setError("This reset link is invalid or has expired. Request a new link to continue.");
    }

    setLoading(false);
  }

  async function handleGoogleSignIn() {
    setLoading(true);
    resetFeedback();

    try {
      const { error } = await authClient.signIn.social({
        provider: "google",
        callbackURL: postAuthRedirect,
      });

      if (error) {
        setError(error.message ?? "Failed to start Google sign-in.");
        setLoading(false);
      }
    } catch {
      setError("Failed to start Google sign-in.");
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-white text-slate-900 dark:bg-[#080c14] dark:text-white selection:bg-green-500/30 transition-colors duration-300 overflow-hidden">
      <div className="flex min-h-screen flex-col lg:flex-row" style={{ perspective: "1200px" }}>

        {/* ══════════════════════════════════════════════════════════
         *  LEFT PANEL — Cinematic Image with 3D Crossfade
         * ══════════════════════════════════════════════════════════ */}
        <div className="relative hidden w-full lg:flex lg:w-[46%] xl:w-[50%] flex-col overflow-hidden">
          {/* ── Stacked images for crossfade using Tailwind CSS ── */}
          <div className="absolute inset-0 z-0">
            <Image
              src="/images/auth-signin.webp"
              alt="Sign in — Welcome back to TradeEthiopia"
              fill
              className={`object-cover object-center transition-all duration-1000 ease-in-out ${tab === "signin"
                  ? "opacity-100 scale-100"
                  : "opacity-0 scale-105 pointer-events-none"
                }`}
              priority
            />
            <Image
              src="/images/auth-signup.webp"
              alt="Sign up — Start your journey on TradeEthiopia"
              fill
              className={`object-cover object-center transition-all duration-1000 ease-in-out ${tab === "signup"
                  ? "opacity-100 scale-100"
                  : "opacity-0 scale-105 pointer-events-none"
                }`}
              priority
            />
          </div>

          {/* ── Gradient overlay that shifts color with tab ── */}
          <div
            className="absolute inset-0 z-10 transition-all duration-1000 ease-in-out"
            style={{
              background: `linear-gradient(to right, ${slide.gradientFrom}f2 0%, ${slide.gradientFrom}99 40%, transparent 100%)`,
            }}
          />
          <div
            className="absolute inset-0 z-10 transition-all duration-1000 ease-in-out"
            style={{
              background: `linear-gradient(to top, ${slide.gradientFrom}cc 0%, transparent 50%)`,
            }}
          />

          {/* ── Back to Home ── */}
          <Link
            href="/"
            className="absolute left-8 top-8 z-30 flex items-center gap-2 rounded-full border border-white/20 bg-black/35 px-4 py-2 text-sm font-semibold text-white backdrop-blur-md transition-all hover:bg-white/20 hover:scale-[1.02] shadow-md cursor-pointer"
            aria-label="Back to Home"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Home</span>
          </Link>

          {/* ── Overlay content — animates per tab ── */}
          <div className="relative z-20 mt-auto p-10 pb-12 space-y-6">
            <div
              key={tab}
              className={`transition-all duration-700 ease-out ${isTransitioning ? "opacity-0 translate-y-4" : "opacity-100 translate-y-0"
                }`}
            >
              {/* Tab-contextual icon badge */}
              <div className="flex items-center gap-2 mb-4">
                <div
                  className="flex h-8 w-8 items-center justify-center rounded-xl"
                  style={{ background: `${slide.accent}30` }}
                >
                  {tab === "signin" ? (
                    <Sparkles className="h-4 w-4" style={{ color: slide.accent }} />
                  ) : (
                    <Rocket className="h-4 w-4" style={{ color: slide.accent }} />
                  )}
                </div>
                <p
                  className="text-xs font-bold uppercase tracking-[0.22em]"
                  style={{ color: slide.accent }}
                >
                  {slide.label}
                </p>
              </div>

              <h2 className="text-4xl font-extrabold leading-tight tracking-tight text-white xl:text-5xl">
                {slide.headline}
              </h2>
              <p className="mt-3 max-w-sm text-sm text-gray-300 leading-relaxed">
                {slide.subtitle}
              </p>
            </div>

            {/* Trust stats row */}
            <div
              className={`flex gap-4 xl:gap-6 transition-all duration-700 ease-out ${isTransitioning ? "opacity-0 translate-y-4" : "opacity-100 translate-y-0"
                }`}
              key={`stats-${tab}`}
            >
              <div className="flex items-center gap-2.5 rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3 backdrop-blur-sm">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#16a34a]/25">
                  <TrendingUp className="h-4 w-4 text-[#4ade80]" />
                </div>
                <div>
                  <p className="text-sm font-bold text-white">5</p>
                  <p className="text-[10px] text-gray-400">Marketplaces</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3 backdrop-blur-sm">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-500/20">
                  <Globe2 className="h-4 w-4 text-blue-400" />
                </div>
                <div>
                  <p className="text-sm font-bold text-white">Verified</p>
                  <p className="text-[10px] text-gray-400">Suppliers</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3 backdrop-blur-sm">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/20">
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                </div>
                <div>
                  <p className="text-sm font-bold text-white">Secure</p>
                  <p className="text-[10px] text-gray-400">Chapa &amp; card payments</p>
                </div>
              </div>
            </div>

            {/* Decorative dots */}
            <div className="flex gap-2">
              <div
                className="h-1 rounded-full transition-all duration-500"
                style={{
                  width: tab === "signin" ? "2.5rem" : "1.5rem",
                  background: tab === "signin" ? slide.accent : "rgba(255,255,255,0.2)",
                }}
              />
              <div
                className="h-1 rounded-full transition-all duration-500"
                style={{
                  width: tab === "signup" ? "2.5rem" : "1.5rem",
                  background: tab === "signup" ? slide.accent : "rgba(255,255,255,0.2)",
                }}
              />
            </div>
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════
         *  RIGHT PANEL — Auth Form with 3D morph
         * ══════════════════════════════════════════════════════════ */}
        <div
          className="flex flex-1 flex-col items-center justify-center p-6 sm:p-10 lg:p-14 transition-all duration-500 ease-out"
          style={{
            transform: isTransitioning
              ? "rotateY(8deg) scale(0.95) translateZ(-60px)"
              : "rotateY(0deg) scale(1) translateZ(0px)",
            opacity: isTransitioning ? 0 : 1,
            transformStyle: "preserve-3d"
          }}
        >
          <div className="absolute right-6 top-6 z-10 flex items-center gap-3">
            <Link
              href="/"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/80 px-3.5 py-1.5 text-xs font-bold text-slate-700 shadow-2xs backdrop-blur-sm transition hover:bg-slate-100 hover:text-[#16a34a] dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-200 dark:hover:text-[#4ade80]"
              aria-label="Back to Home"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#16a34a]" />
              <span>Back to Home</span>
            </Link>
            <ModeToggle />
          </div>

          <div className="w-full max-w-[420px] space-y-5">
            {/* Header */}
            <div className="space-y-1.5">
              {/* Mobile-only header with Back to Home button */}
              <div className="flex items-center justify-between gap-2 mb-5 lg:hidden">
                <Link
                  href="/"
                  className="flex items-center gap-2 group transition"
                  aria-label="TradeEthiopia Home"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#16a34a] text-white group-hover:bg-[#15803d] transition-colors">
                    <Globe2 className="h-4 w-4" />
                  </div>
                  <span className="text-sm font-bold text-[#16a34a] group-hover:text-[#15803d] transition-colors">TradeEthiopia</span>
                </Link>
                <Link
                  href="/"
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 shadow-2xs transition hover:bg-slate-100 hover:text-[#16a34a] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:text-[#4ade80]"
                  aria-label="Back to Home"
                >
                  <ArrowLeft className="h-3.5 w-3.5 text-[#16a34a]" />
                  <span>Back to Home</span>
                </Link>
              </div>

              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                {session
                  ? "Welcome back"
                  : activeMode === "forgot"
                    ? "Forgot your password?"
                    : activeMode === "reset"
                      ? "Set new password"
                      : tab === "signin"
                        ? "Sign in"
                        : "Create account"}
              </h1>
              {!session && activeMode === "auth" && (
                <p className="text-slate-500 dark:text-gray-400 text-sm">
                  {tab === "signup" ? (
                    <>
                      Already have an account?{" "}
                      <button
                        onClick={() => switchTab("signin")}
                        className="text-[#16a34a] hover:text-[#15803d] hover:underline transition-colors font-medium"
                      >
                        Log in
                      </button>
                    </>
                  ) : (
                    <>
                      Don&apos;t have an account?{" "}
                      <button
                        onClick={() => switchTab("signup")}
                        className="text-[#16a34a] hover:text-[#15803d] hover:underline transition-colors font-medium"
                      >
                        Sign up
                      </button>
                    </>
                  )}
                </p>
              )}
            </div>

            {/* Sliding Tab Segment Control */}
            {!session && activeMode === "auth" && (
              <div className="grid w-full grid-cols-2 rounded-2xl bg-slate-100/80 p-1.5 dark:bg-white/[0.04]">
                <button
                  onClick={() => switchTab("signin")}
                  className={`rounded-xl py-2.5 text-sm font-semibold transition-all duration-300 ${tab === "signin"
                      ? "bg-white text-[#16a34a] shadow-sm dark:bg-[#10141f] dark:text-green-400"
                      : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
                    }`}
                >
                  Sign In
                </button>
                <button
                  onClick={() => switchTab("signup")}
                  className={`rounded-xl py-2.5 text-sm font-semibold transition-all duration-300 ${tab === "signup"
                      ? "bg-white text-[#16a34a] shadow-sm dark:bg-[#10141f] dark:text-green-400"
                      : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
                    }`}
                >
                  Create Account
                </button>
              </div>
            )}

            {/* ── State: Loading session ── */}
            {isPending || showDashboardRedirect ? (
              <div className="flex flex-col items-center justify-center py-12 space-y-4">
                <div className="h-10 w-10 animate-spin rounded-full border-b-2 border-t-2 border-[#16a34a]" />
                <p className="text-sm font-medium text-slate-600 dark:text-gray-300">
                  {showDashboardRedirect ? "Opening your dashboard..." : "Verifying session..."}
                </p>
              </div>

              /* ── State: Forgot password ── */
            ) : activeMode === "forgot" ? (
              <form onSubmit={handleForgotPassword} className="space-y-5">
                <p className="text-sm text-slate-500 dark:text-gray-400">
                  {resetError
                    ? "That reset link is invalid or has expired. Enter your email to request a new one."
                    : "Enter your account email and we’ll send a secure link that expires in one hour."}
                </p>
                <div className="space-y-2">
                  <Label htmlFor="forgot-email" className="text-sm text-slate-600 dark:text-gray-400">
                    Account Email
                  </Label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400 dark:text-gray-500" />
                    <Input
                      id="forgot-email"
                      type="email"
                      placeholder="name@company.com"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      autoComplete="email"
                      required
                      className="h-12 border-slate-200 bg-slate-50 pl-12 focus:border-[#16a34a]/50 focus:ring-[#16a34a]/20 rounded-xl transition-all dark:border-white/10 dark:bg-white/5"
                    />
                  </div>
                </div>
                <FeedbackAlerts error={error} success={success} />
                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 bg-[#16a34a] hover:bg-[#15803d] text-white font-semibold rounded-xl transition-all shadow-lg shadow-[#16a34a]/20"
                >
                  {loading ? "Sending..." : "Send Reset Link"}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white"
                  onClick={() => setAuthMode("auth")}
                >
                  Back to Sign In
                </Button>
              </form>

              /* ── State: Reset password ── */
            ) : activeMode === "reset" ? (
              <form onSubmit={handleResetPassword} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="reset-new-password" className="text-sm text-slate-600 dark:text-gray-400">
                    New Password
                  </Label>
                  <div className="relative">
                    <Input
                      id="reset-new-password"
                      type={showResetPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      minLength={8}
                      maxLength={128}
                      autoComplete="new-password"
                      required
                      className="h-12 border-slate-200 bg-slate-50 pr-12 focus:border-[#16a34a]/50 focus:ring-[#16a34a]/20 rounded-xl transition-all dark:border-white/10 dark:bg-white/5"
                    />
                    <button
                      type="button"
                      onClick={() => setShowResetPassword(!showResetPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:text-gray-500 dark:hover:text-gray-300 transition-colors"
                    >
                      {showResetPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                </div>
                <p className="text-xs text-slate-500 dark:text-gray-400">
                  Use 8–128 characters and avoid reusing a password from another account.
                </p>
                <div className="space-y-2">
                  <Label htmlFor="reset-confirm-password" className="text-sm text-slate-600 dark:text-gray-400">
                    Confirm Password
                  </Label>
                  <div className="relative">
                    <Input
                      id="reset-confirm-password"
                      type={showResetPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      minLength={8}
                      maxLength={128}
                      autoComplete="new-password"
                      required
                      className="h-12 border-slate-200 bg-slate-50 pr-12 focus:border-[#16a34a]/50 focus:ring-[#16a34a]/20 rounded-xl transition-all dark:border-white/10 dark:bg-white/5"
                    />
                    <button
                      type="button"
                      onClick={() => setShowResetPassword(!showResetPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:text-gray-500 dark:hover:text-gray-300 transition-colors"
                    >
                      {showResetPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                </div>
                <FeedbackAlerts error={error} success={success} />
                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 bg-[#16a34a] hover:bg-[#15803d] text-white font-semibold rounded-xl shadow-lg shadow-[#16a34a]/20"
                >
                  {loading ? "Updating..." : "Reset Password"}
                </Button>
                {error && (
                  <Button
                    type="button"
                    variant="ghost"
                    className="w-full text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white"
                    onClick={() => router.replace("/sign-in?error=INVALID_TOKEN")}
                  >
                    Request a New Link
                  </Button>
                )}
              </form>

              /* ── State: Sign In / Sign Up ── */
            ) : (
              <div className="space-y-5">

                {/* ── Social auth row ── */}
                <div className="space-y-3">
                  {/* Google — full button */}
                  <Button
                    variant="outline"
                    type="button"
                    className="w-full h-11 border-slate-200 bg-white hover:bg-slate-50 rounded-xl text-slate-900 transition-all dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10 dark:text-white"
                    onClick={handleGoogleSignIn}
                    disabled={loading}
                    id="btn-google-signin"
                  >
                    <svg className="mr-2.5 h-5 w-5 flex-shrink-0" viewBox="0 0 24 24">
                      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                    </svg>
                    Continue with Google
                  </Button>
                </div>

                {/* Divider */}
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t border-slate-200 dark:border-white/10" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-white dark:bg-[#080c14] px-4 text-slate-400 dark:text-gray-500 tracking-widest font-medium transition-colors">
                      Or with email
                    </span>
                  </div>
                </div>

                {/* Email / password form */}
                <form onSubmit={tab === "signin" ? handleSignIn : handleSignUp} className="space-y-3.5">
                  {tab === "signup" && (
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label htmlFor="input-first-name" className="text-xs text-slate-600 dark:text-gray-400">
                          First Name
                        </Label>
                        <Input
                          id="input-first-name"
                          type="text"
                          placeholder="John"
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          required
                          className="h-11 border-slate-200 bg-slate-50 px-4 focus:border-[#16a34a]/50 focus:ring-[#16a34a]/20 rounded-xl transition-all dark:border-white/10 dark:bg-white/5"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="input-last-name" className="text-xs text-slate-600 dark:text-gray-400">
                          Last Name
                        </Label>
                        <Input
                          id="input-last-name"
                          type="text"
                          placeholder="Doe"
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          required
                          className="h-11 border-slate-200 bg-slate-50 px-4 focus:border-[#16a34a]/50 focus:ring-[#16a34a]/20 rounded-xl transition-all dark:border-white/10 dark:bg-white/5"
                        />
                      </div>
                    </div>
                  )}

                  {tab === "signup" && (
                    <div className="space-y-1.5">
                      <Label htmlFor="input-country" className="text-xs text-slate-600 dark:text-gray-400">
                        Country
                      </Label>
                      <div className="relative flex items-center h-11 w-full rounded-xl border border-slate-200 bg-slate-50 focus-within:border-[#16a34a]/50 focus-within:ring-2 focus-within:ring-[#16a34a]/20 dark:border-white/10 dark:bg-white/5 transition-all">
                        {/* Phone-style Flag & Chevron Trigger Block on the Left */}
                        <div className="flex items-center gap-1.5 pl-3 pr-2.5 h-full border-r border-slate-200 dark:border-white/10 shrink-0 select-none bg-slate-100/70 dark:bg-white/5 rounded-l-xl">
                          <CountryFlag code={country} className="h-4 w-6 rounded-xs shadow-2xs object-cover border border-black/10 dark:border-white/15" />
                          <ChevronDown className="h-3.5 w-3.5 text-slate-400 dark:text-gray-400" />
                        </div>

                        {/* Country Selection Dropdown */}
                        <div className="relative flex-1 h-full">
                          <select
                            id="input-country"
                            value={country}
                            onChange={(e) => setCountry(e.target.value)}
                            required
                            className="h-full w-full appearance-none bg-transparent pl-3 pr-8 text-xs sm:text-sm font-semibold text-slate-900 focus:outline-none dark:text-white cursor-pointer"
                          >
                            {SELLER_COUNTRIES.map((c) => (
                              <option
                                key={c.code}
                                value={c.code}
                                className="bg-white text-slate-900 dark:bg-[#0c1820] dark:text-white py-1.5"
                              >
                                {c.name} ({c.code})
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <Label htmlFor="input-email" className="text-xs text-slate-600 dark:text-gray-400">
                      Email
                    </Label>
                    <div className="relative">
                      <Mail className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400 dark:text-gray-500" />
                      <Input
                        id="input-email"
                        type="email"
                        placeholder="email@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        className="h-11 border-slate-200 bg-slate-50 pl-12 focus:border-[#16a34a]/50 focus:ring-[#16a34a]/20 rounded-xl transition-all dark:border-white/10 dark:bg-white/5"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="input-password" className="text-xs text-slate-600 dark:text-gray-400">
                        Password
                      </Label>
                      {tab === "signin" && (
                        <button
                          type="button"
                          className="text-xs text-[#16a34a] hover:text-[#15803d] hover:underline transition-colors font-medium"
                          onClick={() => {
                            setAuthMode("forgot");
                            setForgotEmail(email);
                          }}
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <Lock className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400 dark:text-gray-500" />
                      <Input
                        id="input-password"
                        type={showPassword ? "text" : "password"}
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        minLength={8}
                        required
                        className="h-11 border-slate-200 bg-slate-50 pl-12 pr-12 focus:border-[#16a34a]/50 focus:ring-[#16a34a]/20 rounded-xl transition-all dark:border-white/10 dark:bg-white/5"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:text-gray-500 dark:hover:text-gray-300 transition-colors"
                      >
                        {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                      </button>
                    </div>
                  </div>

                  {tab === "signup" && (
                    <div className="space-y-1.5">
                      <Label htmlFor="input-confirm-password" className="text-xs text-slate-600 dark:text-gray-400">
                        Confirm Password
                      </Label>
                      <div className="relative">
                        <Lock className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400 dark:text-gray-500" />
                        <Input
                          id="input-confirm-password"
                          type={showPassword ? "text" : "password"}
                          placeholder="••••••••"
                          value={signUpConfirmPassword}
                          onChange={(e) => setSignUpConfirmPassword(e.target.value)}
                          minLength={8}
                          required
                          className="h-11 border-slate-200 bg-slate-50 pl-12 pr-12 focus:border-[#16a34a]/50 focus:ring-[#16a34a]/20 rounded-xl transition-all dark:border-white/10 dark:bg-white/5"
                        />
                      </div>
                    </div>
                  )}

                  {tab === "signup" && (
                    <div className="flex items-center space-x-2 py-1">
                      <input
                        type="checkbox"
                        id="terms"
                        checked={agreeToTerms}
                        onChange={(e) => setAgreeToTerms(e.target.checked)}
                        required
                        className="h-4 w-4 rounded border-slate-300 bg-white text-[#16a34a] focus:ring-[#16a34a] focus:ring-offset-white dark:border-gray-700 dark:bg-gray-800 dark:focus:ring-offset-gray-900 shadow-sm"
                      />
                      <label htmlFor="terms" className="text-xs text-slate-500 dark:text-gray-400">
                        I agree to the{" "}
                        <Link href="/terms" className="text-[#16a34a] hover:underline">
                          Terms & Conditions
                        </Link>
                      </label>
                    </div>
                  )}

                  <FeedbackAlerts error={error} success={success} />

                  <Button
                    type="submit"
                    id="btn-email-submit"
                    disabled={loading}
                    className="w-full h-11 bg-[#16a34a] hover:bg-[#15803d] text-white font-bold rounded-xl shadow-lg shadow-[#16a34a]/25 transition-all active:scale-[0.98]"
                  >
                    {loading ? (
                      <div className="flex items-center gap-2">
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                        Processing...
                      </div>
                    ) : tab === "signin" ? (
                      "Sign In"
                    ) : (
                      "Create account"
                    )}
                  </Button>
                </form>
              </div>
            )}

            <p className="text-center text-xs text-slate-500 dark:text-gray-500 transition-colors">
              Protecting your data is our top priority. Read our{" "}
              <Link href="/privacy" className="underline hover:text-slate-900 dark:hover:text-white">
                Privacy Policy
              </Link>
              .
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}

function FeedbackAlerts({ error, success }: { error: string | null; success: string | null }) {
  return (
    <div className="space-y-3" aria-live="polite" aria-atomic="true">
      {error && (
        <Alert variant="destructive" className="bg-red-500/10 border-red-500/20 text-red-500 py-3 rounded-xl border-none">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="text-xs font-medium">{error}</AlertDescription>
        </Alert>
      )}
      {success && (
        <Alert className="bg-emerald-500/10 border-emerald-500/20 text-emerald-500 py-3 rounded-xl border-none">
          <CheckCircle2 className="h-4 w-4" />
          <AlertDescription className="text-xs font-medium">{success}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}
