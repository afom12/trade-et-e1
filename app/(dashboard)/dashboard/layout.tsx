import type { ReactNode } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import { AdminDashboardShell } from "./_components/admin-dashboard-shell";

const adminUserIds = (process.env.BETTER_AUTH_ADMIN_USER_IDS ?? "")
  .split(",")
  .map((id) => id.trim())
  .filter(Boolean);

export default async function AdminDashboardLayout({ children }: { children: ReactNode }) {
  const isDev = process.env.NODE_ENV === "development";

  let session = null;
  if (!isDev) {
    try {
      const requestHeaders = await headers();
      session = await auth.api.getSession({
        headers: requestHeaders,
      });
    } catch (err) {
      console.warn("Auth getSession timeout or error in AdminDashboardLayout:", err);
    }

    if (!session?.user?.id) {
      redirect("/admin/login");
    }

    const user = (session?.user ?? {}) as { id?: string; role?: string | null };
    const role = user.role?.toLowerCase();
    const isAdminByRole = role === "admin";
    const isAdminById = user.id ? adminUserIds.includes(user.id) : false;

    if (!isAdminByRole && !isAdminById) {
      redirect("/");
    }
  }

  return <AdminDashboardShell>{children}</AdminDashboardShell>;
}
