import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";

import { auth } from "@/lib/auth";
import { isTransientDatabaseError, retryOnce } from "@/lib/transient-database-error";

export const getAuthSession = cache(async () => {
  const requestHeaders = await headers();
  try {
    return await retryOnce(() => auth.api.getSession({ headers: requestHeaders }));
  } catch (err) {
    if (isTransientDatabaseError(err)) {
      console.warn("Transient database connection error during auth getSession:", err);
    } else {
      console.warn("Auth getSession failed:", err);
    }
    return null;
  }
});

/**
 * Server Component / layout guard for any signed-in user (no role check).
 * Redirects to sign-in, preserving the current path as callbackUrl.
 */
export async function requireAuthPage(callbackPath?: string) {
  const session = await getAuthSession();

  if (!session?.user?.id) {
    const suffix = callbackPath ? `?callbackUrl=${encodeURIComponent(callbackPath)}` : "";
    redirect(`/sign-in${suffix}`);
  }

  return session;
}

/**
 * API route guard for any signed-in user. Returns the session on success,
 * or a ready-to-return NextResponse describing the auth failure.
 */
export async function requireAuthApi() {
  const session = await getAuthSession();

  if (!session?.user?.id) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) } as const;
  }

  return { session } as const;
}
