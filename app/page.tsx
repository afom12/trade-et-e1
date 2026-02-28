"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";

type Tab = "signin" | "signup";

export default function Page() {
  const { data: session, isPending } = authClient.useSession();

  const [tab, setTab] = useState<Tab>("signin");
  const [name, setName]       = useState("");
  const [email, setEmail]     = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const reset = () => { setError(null); setSuccess(null); };

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); reset();
    const { error } = await authClient.signUp.email({ name, email, password });
    setLoading(false);
    if (error) setError(error.message ?? "Sign-up failed");
    else setSuccess("Account created! You are now signed in.");
  }

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); reset();
    const { error } = await authClient.signIn.email({ email, password });
    setLoading(false);
    if (error) setError(error.message ?? "Sign-in failed");
    else setSuccess("Signed in successfully!");
  }

  async function handleGoogleSignIn() {
    setLoading(true); reset();
    await authClient.signIn.social({ provider: "google" });
    setLoading(false);
  }

  async function handleSignOut() {
    setLoading(true); reset();
    await authClient.signOut();
    setLoading(false);
    setSuccess("Signed out.");
  }

  return (
    <div style={styles.root}>
      <div style={styles.card}>
        {/* Header */}
        <div style={styles.header}>
          <div style={styles.logo}>🔐</div>
          <h1 style={styles.title}>Auth Test</h1>
          <p style={styles.subtitle}>Better Auth · Email &amp; Google</p>
        </div>

        {/* ── Signed-in state ── */}
        {isPending ? (
          <p style={styles.muted}>Checking session…</p>
        ) : session ? (
          <div style={styles.sessionBox}>
            <p style={styles.sessionLabel}>✅ Signed in as</p>
            <p style={styles.sessionEmail}>{session.user.email}</p>
            <p style={styles.sessionSub}>Name: {session.user.name}</p>
            <p style={styles.sessionSub}>ID: {session.user.id}</p>
            <button
              id="btn-signout"
              style={{ ...styles.btn, ...styles.btnDanger }}
              onClick={handleSignOut}
              disabled={loading}
            >
              {loading ? "Signing out…" : "Sign Out"}
            </button>
          </div>
        ) : (
          <>
            {/* ── Tabs ── */}
            <div style={styles.tabs}>
              {(["signin", "signup"] as Tab[]).map((t) => (
                <button
                  key={t}
                  id={`tab-${t}`}
                  style={{ ...styles.tab, ...(tab === t ? styles.tabActive : {}) }}
                  onClick={() => { setTab(t); reset(); }}
                >
                  {t === "signin" ? "Sign In" : "Sign Up"}
                </button>
              ))}
            </div>

            {/* ── Form ── */}
            <form
              id={`form-${tab}`}
              onSubmit={tab === "signin" ? handleSignIn : handleSignUp}
              style={styles.form}
            >
              {tab === "signup" && (
                <div style={styles.field}>
                  <label style={styles.label}>Full Name</label>
                  <input
                    id="input-name"
                    style={styles.input}
                    type="text"
                    placeholder="Jane Doe"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
              )}

              <div style={styles.field}>
                <label style={styles.label}>Email</label>
                <input
                  id="input-email"
                  style={styles.input}
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div style={styles.field}>
                <label style={styles.label}>Password</label>
                <input
                  id="input-password"
                  style={styles.input}
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={8}
                />
              </div>

              {error   && <div style={styles.alertError}>⚠ {error}</div>}
              {success && <div style={styles.alertSuccess}>✓ {success}</div>}

              <button
                id={`btn-${tab}`}
                style={{ ...styles.btn, ...styles.btnPrimary }}
                type="submit"
                disabled={loading}
              >
                {loading ? "Please wait…" : tab === "signin" ? "Sign In" : "Create Account"}
              </button>
            </form>

            {/* ── Divider ── */}
            <div style={styles.divider}><span style={styles.dividerText}>or</span></div>

            {/* ── Google ── */}
            <button
              id="btn-google"
              style={{ ...styles.btn, ...styles.btnGoogle }}
              onClick={handleGoogleSignIn}
              disabled={loading}
            >
              <GoogleIcon />
              Continue with Google
            </button>
          </>
        )}
      </div>
    </div>
  );
}

/* ── Google SVG Icon ── */
function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" style={{ marginRight: 8 }}>
      <path fill="#4285F4" d="M44.5 20H24v8.5h11.8C34.3 33.8 29.7 37 24 37c-7.2 0-13-5.8-13-13s5.8-13 13-13c3.1 0 6 1.1 8.2 3l6-6C34.5 5.4 29.5 3 24 3 12.4 3 3 12.4 3 24s9.4 21 21 21c10.9 0 20-7.9 20-21 0-1.3-.1-2.7-.5-4z"/>
      <path fill="#34A853" d="M6.3 14.7l7 5.1C15.1 16.1 19.2 13 24 13c3.1 0 6 1.1 8.2 3l6-6C34.5 5.4 29.5 3 24 3 16.2 3 9.4 7.9 6.3 14.7z"/>
      <path fill="#FBBC05" d="M24 45c5.4 0 10.3-1.9 14.1-5l-6.5-5.3C29.7 36.3 27 37 24 37c-5.6 0-10.3-3.2-11.8-7.5l-7 5.4C8.9 41.2 15.9 45 24 45z"/>
      <path fill="#EA4335" d="M44.5 20H24v8.5h11.8c-.8 2.4-2.4 4.4-4.4 5.8l6.5 5.3C41.9 36.4 45 30.7 45 24c0-1.3-.1-2.7-.5-4z"/>
    </svg>
  );
}

/* ── Inline Styles ── */
const styles: Record<string, React.CSSProperties> = {
  root: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "linear-gradient(135deg, #0f0f1a 0%, #1a1a2e 50%, #16213e 100%)",
    fontFamily: "'Inter', system-ui, sans-serif",
    padding: "2rem",
  },
  card: {
    background: "rgba(255,255,255,0.05)",
    backdropFilter: "blur(20px)",
    border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: "1.5rem",
    padding: "2.5rem",
    width: "100%",
    maxWidth: "420px",
    boxShadow: "0 25px 50px rgba(0,0,0,0.5)",
  },
  header: { textAlign: "center", marginBottom: "2rem" },
  logo:   { fontSize: "2.5rem", marginBottom: ".5rem" },
  title:  { fontSize: "1.75rem", fontWeight: 700, color: "#fff", margin: 0 },
  subtitle: { color: "rgba(255,255,255,0.45)", fontSize: ".875rem", marginTop: ".25rem" },
  muted:  { color: "rgba(255,255,255,0.4)", textAlign: "center" },

  /* session box */
  sessionBox:   { textAlign: "center" },
  sessionLabel: { color: "rgba(255,255,255,0.5)", fontSize: ".8rem", marginBottom: ".25rem" },
  sessionEmail: { color: "#a78bfa", fontSize: "1.1rem", fontWeight: 600 },
  sessionSub:   { color: "rgba(255,255,255,0.45)", fontSize: ".8rem", margin: ".15rem 0" },

  /* tabs */
  tabs: { display: "flex", gap: ".5rem", marginBottom: "1.5rem" },
  tab: {
    flex: 1, padding: ".625rem", borderRadius: ".75rem",
    border: "1px solid rgba(255,255,255,0.1)",
    background: "transparent", color: "rgba(255,255,255,0.45)",
    cursor: "pointer", fontWeight: 500, fontSize: ".875rem",
    transition: "all .2s",
  },
  tabActive: {
    background: "rgba(167,139,250,0.15)",
    borderColor: "#a78bfa",
    color: "#a78bfa",
  },

  /* form */
  form:  { display: "flex", flexDirection: "column", gap: "1rem" },
  field: { display: "flex", flexDirection: "column", gap: ".4rem" },
  label: { color: "rgba(255,255,255,0.6)", fontSize: ".8rem", fontWeight: 500 },
  input: {
    background: "rgba(255,255,255,0.07)",
    border: "1px solid rgba(255,255,255,0.12)",
    borderRadius: ".75rem",
    padding: ".75rem 1rem",
    color: "#fff",
    fontSize: ".9rem",
    outline: "none",
    transition: "border-color .2s",
  },

  /* alerts */
  alertError: {
    background: "rgba(239,68,68,0.15)", border: "1px solid rgba(239,68,68,0.3)",
    color: "#fca5a5", borderRadius: ".75rem", padding: ".75rem 1rem", fontSize: ".85rem",
  },
  alertSuccess: {
    background: "rgba(34,197,94,0.15)", border: "1px solid rgba(34,197,94,0.3)",
    color: "#86efac", borderRadius: ".75rem", padding: ".75rem 1rem", fontSize: ".85rem",
  },

  /* divider */
  divider:     { position: "relative", textAlign: "center", margin: "1.25rem 0", borderTop: "1px solid rgba(255,255,255,0.1)" },
  dividerText: { position: "relative", top: "-.65rem", background: "transparent", color: "rgba(255,255,255,0.35)", fontSize: ".8rem", padding: "0 .75rem" },

  /* buttons */
  btn: {
    width: "100%", padding: ".8rem 1rem", borderRadius: ".875rem",
    border: "none", cursor: "pointer", fontWeight: 600, fontSize: ".9rem",
    display: "flex", alignItems: "center", justifyContent: "center",
    transition: "opacity .2s, transform .1s",
    marginTop: ".25rem",
  },
  btnPrimary: { background: "linear-gradient(135deg,#7c3aed,#a78bfa)", color: "#fff" },
  btnDanger:  { background: "rgba(239,68,68,0.2)", color: "#fca5a5", border: "1px solid rgba(239,68,68,0.3)", marginTop: "1.5rem" },
  btnGoogle:  { background: "rgba(255,255,255,0.08)", color: "#fff", border: "1px solid rgba(255,255,255,0.12)" },
};