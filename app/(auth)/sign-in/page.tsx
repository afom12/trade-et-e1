"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { CheckCircle2, AlertCircle, Lock, Mail, User, LogOut } from "lucide-react";
import { ModeToggle } from "@/components/mode-toggle";

type Tab = "signin" | "signup";
type AuthMode = "auth" | "forgot" | "reset";
type ClientResult = { error?: { message?: string | null } | null };

type PasswordResetClient = {
  requestPasswordReset: (input: { email: string; redirectTo?: string }) => Promise<ClientResult>;
  resetPassword: (input: { token: string; newPassword: string }) => Promise<ClientResult>;
};

export default function SignInPage() {
  const searchParams = useSearchParams();
  const resetToken = searchParams.get("token");
  const passwordResetClient = authClient as unknown as PasswordResetClient;

  const { data: session, isPending } = authClient.useSession();

  const [tab, setTab] = useState<Tab>("signin");
  const [authMode, setAuthMode] = useState<AuthMode>("auth");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [forgotEmail, setForgotEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const activeMode: AuthMode = resetToken ? "reset" : authMode;

  const resetFeedback = () => {
    setError(null);
    setSuccess(null);
  };

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    resetFeedback();

    const { error } = await authClient.signUp.email({ name, email, password });

    setLoading(false);
    if (error) setError(error.message ?? "Sign-up failed");
    else setSuccess("Account created! You are now signed in.");
  }

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    resetFeedback();

    const { error } = await authClient.signIn.email({ email, password });

    setLoading(false);
    if (error) setError(error.message ?? "Sign-in failed");
    else setSuccess("Signed in successfully!");
  }

  async function handleForgotPassword(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    resetFeedback();

    try {
      const result = await passwordResetClient.requestPasswordReset({
        email: forgotEmail,
        redirectTo: `${window.location.origin}/sign-in`,
      });

      if (result?.error) {
        setError(result.error.message ?? "Unable to send reset link.");
      } else {
        setSuccess("If this email exists, a password reset link has been sent.");
      }
    } catch {
      setError("Unable to send reset link.");
    }

    setLoading(false);
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    resetFeedback();

    if (!resetToken) {
      setError("Missing reset token.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const result = await passwordResetClient.resetPassword({
        token: resetToken,
        newPassword,
      });

      if (result?.error) {
        setError(result.error.message ?? "Password reset failed.");
      } else {
        setSuccess("Password reset successful. You can sign in now.");
        setAuthMode("auth");
        setNewPassword("");
        setConfirmPassword("");
        window.history.replaceState({}, "", "/sign-in");
      }
    } catch {
      setError("Password reset failed.");
    }

    setLoading(false);
  }

  async function handleGoogleSignIn() {
    setLoading(true);
    resetFeedback();
    await authClient.signIn.social({ provider: "google" });
    setLoading(false);
  }

  async function handleSignOut() {
    setLoading(true);
    resetFeedback();
    await authClient.signOut();
    setLoading(false);
    setSuccess("Signed out.");
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-background relative overflow-hidden transition-colors duration-500">
      <div className="absolute inset-0 bg-gradient-to-br from-violet-500/5 via-transparent to-indigo-500/5" />
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-violet-500/10 blur-[120px] rounded-full" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-indigo-500/10 blur-[120px] rounded-full" />

      <div className="absolute top-6 right-6 z-50">
        <ModeToggle />
      </div>

      <Card className="w-full max-w-[420px] bg-card/50 backdrop-blur-2xl border-border/50 shadow-2xl relative z-10 overflow-hidden transform transition-all duration-300">
        <CardHeader className="text-center space-y-2 pb-6">
          <div className="mx-auto w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center text-3xl mb-2 shadow-inner">
            🔐
          </div>
          <CardTitle className="text-3xl font-bold tracking-tight bg-gradient-to-br from-foreground to-foreground/70 bg-clip-text text-transparent">
            Trade Ethiopia
          </CardTitle>
          <CardDescription className="text-muted-foreground text-sm font-medium">
            {session ? "Welcome back!" : "Unlock premium trade features"}
          </CardDescription>
        </CardHeader>

        <CardContent>
          {isPending ? (
            <div className="flex flex-col items-center justify-center py-12 space-y-4">
              <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-primary"></div>
              <p className="text-muted-foreground animate-pulse text-sm">Verifying session…</p>
            </div>
          ) : session ? (
            <div className="space-y-6 flex flex-col items-center py-4">
              <div className="w-full p-5 rounded-2xl bg-primary/5 border border-primary/10 text-center space-y-2 group transition-all hover:bg-primary/10">
                <p className="text-primary text-xs font-bold uppercase tracking-[0.2em] mb-1 flex items-center justify-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-primary animate-pulse" /> Certified Session
                </p>
                <div className="space-y-1">
                  <p className="text-foreground text-lg font-bold truncate">{session.user.email}</p>
                  <p className="text-muted-foreground text-sm font-medium">{session.user.name}</p>
                </div>
              </div>

              <Button
                variant="destructive"
                className="w-full py-6 rounded-xl font-bold text-base transition-all hover:scale-[1.02] active:scale-[0.98] shadow-lg shadow-destructive/10"
                onClick={handleSignOut}
                disabled={loading}
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <span className="animate-spin text-xl leading-none">◌</span> Signing out…
                  </span>
                ) : (
                  <span className="flex items-center gap-2 font-bold">
                    <LogOut className="h-5 w-5" /> Sign Out
                  </span>
                )}
              </Button>
            </div>
          ) : activeMode === "forgot" ? (
            <form onSubmit={handleForgotPassword} className="space-y-5">
              <div className="space-y-2.5">
                <Label htmlFor="forgot-email" className="text-muted-foreground text-[10px] font-black uppercase tracking-widest pl-1">Account Email</Label>
                <div className="relative group">
                  <div className="absolute left-3.5 top-1/2 -translate-y-1/2 flex items-center justify-center p-1 rounded-md bg-muted group-focus-within:bg-primary/10 transition-colors">
                    <Mail className="h-3.5 w-3.5 text-muted-foreground group-focus-within:text-primary transition-colors" />
                  </div>
                  <Input
                    id="forgot-email"
                    type="email"
                    placeholder="name@company.com"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    required
                    className="bg-muted/30 border-border/50 text-foreground placeholder:text-muted-foreground/30 pl-12 h-14 rounded-2xl"
                  />
                </div>
              </div>

              {error && (
                <Alert variant="destructive" className="bg-destructive/5 border-destructive/20 text-destructive rounded-2xl mt-4">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription className="font-medium">{error}</AlertDescription>
                </Alert>
              )}

              {success && (
                <Alert className="bg-primary/5 border-primary/20 text-primary rounded-2xl mt-4 font-medium">
                  <CheckCircle2 className="h-4 w-4" />
                  <AlertDescription>{success}</AlertDescription>
                </Alert>
              )}

              <Button type="submit" disabled={loading} className="w-full py-7 mt-2 rounded-2xl bg-primary text-primary-foreground font-black text-base">
                {loading ? "Sending reset link..." : "Send Reset Link"}
              </Button>

              <Button type="button" variant="ghost" className="w-full" onClick={() => { setAuthMode("auth"); resetFeedback(); }}>
                Back to Sign In
              </Button>
            </form>
          ) : activeMode === "reset" ? (
            <form onSubmit={handleResetPassword} className="space-y-5">
              <div className="space-y-2.5">
                <Label htmlFor="reset-new-password" className="text-muted-foreground text-[10px] font-black uppercase tracking-widest pl-1">New Password</Label>
                <div className="relative group">
                  <div className="absolute left-3.5 top-1/2 -translate-y-1/2 flex items-center justify-center p-1 rounded-md bg-muted group-focus-within:bg-primary/10 transition-colors">
                    <Lock className="h-3.5 w-3.5 text-muted-foreground group-focus-within:text-primary transition-colors" />
                  </div>
                  <Input
                    id="reset-new-password"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    minLength={8}
                    className="bg-muted/30 border-border/50 text-foreground pl-12 h-14 rounded-2xl"
                  />
                </div>
              </div>

              <div className="space-y-2.5">
                <Label htmlFor="reset-confirm-password" className="text-muted-foreground text-[10px] font-black uppercase tracking-widest pl-1">Confirm Password</Label>
                <Input
                  id="reset-confirm-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={8}
                  className="bg-muted/30 border-border/50 text-foreground h-14 rounded-2xl"
                />
              </div>

              {error && (
                <Alert variant="destructive" className="bg-destructive/5 border-destructive/20 text-destructive rounded-2xl mt-4">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription className="font-medium">{error}</AlertDescription>
                </Alert>
              )}

              {success && (
                <Alert className="bg-primary/5 border-primary/20 text-primary rounded-2xl mt-4 font-medium">
                  <CheckCircle2 className="h-4 w-4" />
                  <AlertDescription>{success}</AlertDescription>
                </Alert>
              )}

              <Button type="submit" disabled={loading} className="w-full py-7 mt-2 rounded-2xl bg-primary text-primary-foreground font-black text-base">
                {loading ? "Updating password..." : "Reset Password"}
              </Button>
            </form>
          ) : (
            <Tabs defaultValue="signin" className="w-full" onValueChange={(v) => { setTab(v as Tab); resetFeedback(); }}>
              <TabsList className="grid w-full grid-cols-2 bg-muted/50 p-1.5 rounded-2xl mb-8">
                <TabsTrigger
                  value="signin"
                  className="rounded-xl data-[state=active]:bg-background data-[state=active]:text-primary data-[state=active]:shadow-sm transition-all duration-300 font-semibold"
                >
                  Sign In
                </TabsTrigger>
                <TabsTrigger
                  value="signup"
                  className="rounded-xl data-[state=active]:bg-background data-[state=active]:text-primary data-[state=active]:shadow-sm transition-all duration-300 font-semibold"
                >
                  Sign Up
                </TabsTrigger>
              </TabsList>

              <form onSubmit={tab === "signin" ? handleSignIn : handleSignUp} className="space-y-5">
                {tab === "signup" && (
                  <div className="space-y-2.5">
                    <Label htmlFor="input-name" className="text-muted-foreground text-[10px] font-black uppercase tracking-widest pl-1">Full Name</Label>
                    <div className="relative group">
                      <div className="absolute left-3.5 top-1/2 -translate-y-1/2 flex items-center justify-center p-1 rounded-md bg-muted group-focus-within:bg-primary/10 transition-colors">
                        <User className="h-3.5 w-3.5 text-muted-foreground group-focus-within:text-primary transition-colors" />
                      </div>
                      <Input
                        id="input-name"
                        type="text"
                        placeholder="Jane Doe"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                        className="bg-muted/30 border-border/50 text-foreground placeholder:text-muted-foreground/30 pl-12 h-14 rounded-2xl"
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-2.5">
                  <Label htmlFor="input-email" className="text-muted-foreground text-[10px] font-black uppercase tracking-widest pl-1">Email Access</Label>
                  <div className="relative group">
                    <div className="absolute left-3.5 top-1/2 -translate-y-1/2 flex items-center justify-center p-1 rounded-md bg-muted group-focus-within:bg-primary/10 transition-colors">
                      <Mail className="h-3.5 w-3.5 text-muted-foreground group-focus-within:text-primary transition-colors" />
                    </div>
                    <Input
                      id="input-email"
                      type="email"
                      placeholder="name@company.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="bg-muted/30 border-border/50 text-foreground placeholder:text-muted-foreground/30 pl-12 h-14 rounded-2xl"
                    />
                  </div>
                </div>

                <div className="space-y-2.5">
                  <Label htmlFor="input-password" className="text-muted-foreground text-[10px] font-black uppercase tracking-widest pl-1">Security Key</Label>
                  <div className="relative group">
                    <div className="absolute left-3.5 top-1/2 -translate-y-1/2 flex items-center justify-center p-1 rounded-md bg-muted group-focus-within:bg-primary/10 transition-colors">
                      <Lock className="h-3.5 w-3.5 text-muted-foreground group-focus-within:text-primary transition-colors" />
                    </div>
                    <Input
                      id="input-password"
                      type="password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      minLength={8}
                      className="bg-muted/30 border-border/50 text-foreground placeholder:text-muted-foreground/30 pl-12 h-14 rounded-2xl"
                    />
                  </div>

                  {tab === "signin" && (
                    <button
                      type="button"
                      className="text-xs font-semibold text-primary hover:underline"
                      onClick={() => {
                        setAuthMode("forgot");
                        setForgotEmail(email);
                        resetFeedback();
                      }}
                    >
                      Forgot password?
                    </button>
                  )}
                </div>

                {error && (
                  <Alert variant="destructive" className="bg-destructive/5 border-destructive/20 text-destructive rounded-2xl mt-4 animate-in fade-in slide-in-from-top-1 duration-300">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription className="font-medium">{error}</AlertDescription>
                  </Alert>
                )}

                {success && (
                  <Alert className="bg-primary/5 border-primary/20 text-primary rounded-2xl mt-4 animate-in fade-in slide-in-from-top-1 duration-300 font-medium">
                    <CheckCircle2 className="h-4 w-4" />
                    <AlertDescription>{success}</AlertDescription>
                  </Alert>
                )}

                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full py-7 mt-2 rounded-2xl bg-primary text-primary-foreground hover:bg-primary/90 shadow-[0_8px_30px_rgb(var(--primary)/0.3)] font-black text-base transition-all hover:scale-[1.01] active:scale-[0.99]"
                >
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <span className="animate-spin text-xl leading-none">◌</span> Processing…
                    </span>
                  ) : tab === "signin" ? (
                    "Initiate Secure Login"
                  ) : (
                    "Authorize New Account"
                  )}
                </Button>
              </form>

              <div className="relative my-10 px-4">
                <div className="absolute inset-0 flex items-center">
                  <Separator className="bg-border/40" />
                </div>
                <div className="relative flex justify-center text-[10px] uppercase font-black tracking-[0.3em]">
                  <span className="bg-card px-4 text-muted-foreground/40">Alternative Authentication</span>
                </div>
              </div>

              <Button
                variant="outline"
                type="button"
                className="w-full py-7 rounded-2xl border-border/60 bg-transparent hover:bg-muted/40 text-foreground font-bold transition-all hover:scale-[1.01] active:scale-[0.99]"
                onClick={handleGoogleSignIn}
                disabled={loading}
              >
                <div className="flex items-center justify-center gap-3">
                  <GoogleIcon />
                  <span className="tracking-tight">Authorize with Google Identity</span>
                </div>
              </Button>
            </Tabs>
          )}
        </CardContent>

        <CardFooter className="pt-6 pb-10 flex flex-col gap-4 text-center">
          <p className="text-muted-foreground/30 text-[10px] px-8 leading-relaxed font-medium">
            Protected by trade-grade encryption. Trade Ethiopia ensures your credentials are never shared.
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48">
      <path fill="#4285F4" d="M44.5 20H24v8.5h11.8C34.3 33.8 29.7 37 24 37c-7.2 0-13-5.8-13-13s5.8-13 13-13c3.1 0 6 1.1 8.2 3l6-6C34.5 5.4 29.5 3 24 3 12.4 3 3 12.4 3 24s9.4 21 21 21c10.9 0 20-7.9 20-21 0-1.3-.1-2.7-.5-4z"/>
      <path fill="#34A853" d="M6.3 14.7l7 5.1C15.1 16.1 19.2 13 24 13c3.1 0 6 1.1 8.2 3l6-6C34.5 5.4 29.5 3 24 3 16.2 3 9.4 7.9 6.3 14.7z"/>
      <path fill="#FBBC05" d="M24 45c5.4 0 10.3-1.9 14.1-5l-6.5-5.3C29.7 36.3 27 37 24 37c-5.6 0-10.3-3.2-11.8-7.5l-7 5.4C8.9 41.2 15.9 45 24 45z"/>
      <path fill="#EA4335" d="M44.5 20H24v8.5h11.8c-.8 2.4-2.4 4.4-4.4 5.8l6.5 5.3C41.9 36.4 45 30.7 45 24c0-1.3-.1-2.7-.5-4z"/>
    </svg>
  );
}
