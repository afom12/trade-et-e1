import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";

import { auth } from "@/lib/auth";

const adminUserIds = (process.env.BETTER_AUTH_ADMIN_USER_IDS ?? "")
  .split(",")
  .map((id) => id.trim())
  .filter(Boolean);

type SessionUser = {
  id: string;
  role?: string | null;
};

export function isAdminUser(user: SessionUser): boolean {
  return user.role?.toLowerCase() === "admin" || adminUserIds.includes(user.id);
}

export const getSession = cache(async () => {
  const requestHeaders = await headers();
  try {
    return await auth.api.getSession({ headers: requestHeaders });
  } catch (err) {
    console.warn("Auth getSession failed:", err);
    return null;
  }
});

/**
 * Server Component / layout guard. Redirects unauthenticated users to the
 * admin login page and non-admin users to the public site.
 */
export async function requireAdminPage() {
  const session = await getSession();

  if (!session?.user?.id) {
    redirect("/admin/login");
  }

  if (!isAdminUser(session.user as SessionUser)) {
    redirect("/");
  }

  return session;
}

/**
 * API route guard. Returns the session on success, or a ready-to-return
 * NextResponse describing the auth failure.
 */
export async function requireAdminApi() {
  const session = await getSession();

  if (!session?.user?.id) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) } as const;
  }

  if (!isAdminUser(session.user as SessionUser)) {
    return {
      error: NextResponse.json({ error: "Forbidden. Admin access required." }, { status: 403 }),
    } as const;
  }

  return { session } as const;
}
