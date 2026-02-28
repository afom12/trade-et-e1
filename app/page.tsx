import Link from "next/link";

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-[#07080f] text-white font-sans">

      {/* ── Nav ── */}
      <nav className="fixed top-0 inset-x-0 z-50 flex items-center justify-between px-6 py-4 border-b border-white/5 backdrop-blur-md bg-[#07080f]/70">
        <div className="flex items-center gap-2 font-semibold text-lg tracking-tight">
          <span className="text-2xl">🇪🇹</span>
          <span className="text-white">Trade</span>
          <span className="text-violet-400">Ethiopia</span>
        </div>
        <div className="flex items-center gap-4">
          <Link
            href="/sign-in"
            className="text-sm text-white/60 hover:text-white transition-colors"
          >
            Sign In
          </Link>
          <Link
            href="/sign-in"
            className="text-sm px-4 py-2 rounded-full bg-violet-600 hover:bg-violet-500 transition-colors font-medium"
          >
            Get Started
          </Link>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section className="relative flex flex-col items-center justify-center min-h-screen text-center px-6 pt-24 pb-16 overflow-hidden">
        {/* Background glow */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-violet-700/20 blur-[120px]" />
          <div className="absolute bottom-0 right-0 w-[400px] h-[400px] rounded-full bg-blue-700/10 blur-[100px]" />
        </div>

        <div className="relative z-10 max-w-3xl mx-auto space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs text-white/50 mb-2">
            <span className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-pulse" />
            Now in early access
          </div>

          <h1 className="text-5xl sm:text-6xl font-bold leading-tight tracking-tight">
            Trade smarter<br />
            <span className="bg-gradient-to-r from-violet-400 to-blue-400 bg-clip-text text-transparent">
              across Ethiopia
            </span>
          </h1>

          <p className="text-lg text-white/50 max-w-xl mx-auto leading-relaxed">
            The modern platform for managing trade, commerce, and business operations — built for Ethiopian markets.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link
              href="/sign-in"
              id="cta-get-started"
              className="px-7 py-3.5 rounded-full bg-gradient-to-r from-violet-600 to-violet-500 hover:from-violet-500 hover:to-violet-400 text-white font-semibold text-sm shadow-lg shadow-violet-900/40 transition-all duration-200 hover:scale-105"
            >
              Get Started — it&apos;s free
            </Link>
            <Link
              href="#features"
              className="px-7 py-3.5 rounded-full border border-white/10 hover:border-white/20 text-white/60 hover:text-white text-sm font-medium transition-all duration-200"
            >
              Learn more ↓
            </Link>
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section id="features" className="relative max-w-5xl mx-auto px-6 pb-32">
        <div className="text-center mb-14">
          <h2 className="text-3xl font-bold tracking-tight">Everything you need</h2>
          <p className="text-white/40 mt-3 text-sm">A complete suite of tools for modern Ethiopian trade.</p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {features.map((f) => (
            <div
              key={f.title}
              className="group relative rounded-2xl border border-white/5 bg-white/[0.03] p-6 hover:border-violet-500/30 hover:bg-white/[0.06] transition-all duration-300"
            >
              <div className="text-2xl mb-3">{f.icon}</div>
              <h3 className="font-semibold text-sm text-white mb-1">{f.title}</h3>
              <p className="text-xs text-white/40 leading-relaxed">{f.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── CTA Banner ── */}
      <section className="border-t border-white/5 px-6 py-20 text-center">
        <h2 className="text-3xl font-bold mb-3">Ready to get started?</h2>
        <p className="text-white/40 text-sm mb-8">Join thousands of Ethiopian traders already on the platform.</p>
        <Link
          href="/sign-in"
          id="cta-footer"
          className="inline-flex px-8 py-3.5 rounded-full bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 text-white font-semibold text-sm shadow-xl shadow-violet-900/30 transition-all duration-200 hover:scale-105"
        >
          Create your account →
        </Link>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-white/5 px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-white/25">
        <span>© {new Date().getFullYear()} Trade Ethiopia. All rights reserved.</span>
        <div className="flex gap-4">
          <Link href="#" className="hover:text-white/50 transition-colors">Privacy</Link>
          <Link href="#" className="hover:text-white/50 transition-colors">Terms</Link>
          <Link href="/sign-in" className="hover:text-white/50 transition-colors">Sign In</Link>
        </div>
      </footer>

    </main>
  );
}

const features = [
  {
    icon: "🏪",
    title: "Shop Management",
    description: "Register and manage your shops, products, and inventory in one place.",
  },
  {
    icon: "👥",
    title: "Customer & Student Tracking",
    description: "Keep records of clients, fees, and student data with ease.",
  },
  {
    icon: "📅",
    title: "Smart Scheduling",
    description: "Auto-generate optimized timetables and schedules for your operations.",
  },
  {
    icon: "🔐",
    title: "Secure Auth",
    description: "Email/password and Google sign-in backed by a robust auth layer.",
  },
  {
    icon: "📊",
    title: "Reports & Analytics",
    description: "Gain insights with clear dashboards and exportable reports.",
  },
  {
    icon: "🌍",
    title: "Built for Ethiopia",
    description: "Designed with local context, currencies, and trade regulations in mind.",
  },
];