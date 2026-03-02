"use client";

import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ModeToggle } from "./mode-toggle";

export function Navigation() {
  const { data: session, isPending } = authClient.useSession();
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleSignOut = async () => {
    setLoading(true);
    await authClient.signOut();
    setLoading(false);
    router.refresh();
  };

  return (
    <nav className="fixed top-0 inset-x-0 z-50 flex items-center justify-between px-6 py-4 border-b border-white/5 backdrop-blur-md bg-[#07080f]/70">
      <div className="flex items-center gap-2 font-semibold text-lg tracking-tight">
        <span className="text-2xl">🇪🇹</span>
        <span className="text-white">Trade</span>
        <span className="text-violet-400">Ethiopia</span>
      </div>
      <div className="flex items-center gap-4">
        {session ? (
          <>
            <span className="text-sm text-white/60">
              {session.user.name ?? session.user.email}
            </span>
            <button
              onClick={handleSignOut}
              disabled={loading}
              className="text-sm px-4 py-2 rounded-full hover:bg-red-600/20 transition-colors font-medium border border-red-400/20"
            >
              {loading ? "Signing out..." : "Sign Out"}
            </button>
          </>
        ) : (
          <>
            <Link
              href="/sign-in"
              className="text-sm text-white/60 hover:text-white transition-colors"
            >
              Sign In | Register
            </Link>
            <Link
              href="/sign-in"
              className="text-sm px-4 py-2 rounded-full bg-violet-600 hover:bg-violet-500 transition-colors font-medium text-white"
            >
              Get Started
            </Link>
          </>
        )}
        <ModeToggle />
      </div>
    </nav>
  );
}
