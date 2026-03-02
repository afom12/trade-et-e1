import type { ReactNode } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import { AdminSidebar } from "./_components/admin-sidebar";

const adminUserIds = (process.env.BETTER_AUTH_ADMIN_USER_IDS ?? "")
  .split(",")
  .map((id) => id.trim())
  .filter(Boolean);

export default async function AdminDashboardLayout({ children }: { children: ReactNode }) {
  const requestHeaders = await headers();
  const session = await auth.api.getSession({
    headers: requestHeaders,
  });

  if (!session?.user?.id) {
    redirect("/sign-in");
  }

  const user = session.user as { id: string; role?: string | null };
  const role = user.role?.toLowerCase();
  const isAdminByRole = role === "admin";
  const isAdminById = adminUserIds.includes(user.id);

  if (!isAdminByRole && !isAdminById) {
    redirect("/");
  }

  return (
    <main className="h-screen overflow-hidden bg-[#d9dde2] text-slate-800 dark:bg-[#0b1020] dark:text-slate-100">
      <div className="grid h-screen w-full grid-cols-1 overflow-hidden bg-[#f7f8fa] dark:bg-[#0f172a] md:grid-cols-[240px_1fr]">
        <AdminSidebar />

        <section className="min-w-0 overflow-y-auto bg-[#f3f4f6] dark:bg-[#0b1223]">{children}</section>
      </div>
    </main>
  );
}
