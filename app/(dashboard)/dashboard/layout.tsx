import type { ReactNode } from "react";

import { requireAdminPage } from "@/lib/require-admin";
import { AdminDashboardShell } from "./_components/admin-dashboard-shell";

export default async function AdminDashboardLayout({ children }: { children: ReactNode }) {
  await requireAdminPage();

  return <AdminDashboardShell>{children}</AdminDashboardShell>;
}
