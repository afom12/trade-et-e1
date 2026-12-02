import { NextResponse } from "next/server";
import { requireAdminApi, isAdminUser, getSession } from "@/lib/require-admin";

export const AdminPermissions = [
  "PACKAGE_VIEW",
  "PACKAGE_MANAGE",
  "SUBSCRIPTION_VIEW",
  "SUBSCRIPTION_APPROVE",
  "SUBSCRIPTION_CANCEL",
  "REVENUE_VIEW",
  /** Re-verify, refund, or sign off gateway payments (Chapa). */
  "PAYMENT_MANAGE",
] as const;

export type AdminPermission = typeof AdminPermissions[number];

type AdminSession = NonNullable<Awaited<ReturnType<typeof getSession>>>;

export type RequireAdminPermissionResult =
  | { session: AdminSession; error?: never }
  | { error: NextResponse; session?: never };

/**
 * Checks whether an admin session user possesses a given permission.
 * By default, global platform administrators and users with role 'admin'
 * possess all Package Manager permissions.
 * Granular permissions can also be extended via custom roles or user claims.
 */
export function hasAdminPermission(
  user: { id: string; role?: string | null; permissions?: string[] },
  permission: AdminPermission
): boolean {
  if (isAdminUser(user)) {
    return true;
  }
  if (Array.isArray(user.permissions)) {
    return user.permissions.includes(permission) || user.permissions.includes("*");
  }
  return false;
}

/**
 * Server-side API guard that enforces a specific AdminPackage permission.
 * Returns { session } on success, or { error: NextResponse } on failure.
 */
export async function requireAdminPermission(
  permission: AdminPermission
): Promise<RequireAdminPermissionResult> {
  const auth = await requireAdminApi();
  if (auth.error) {
    return { error: auth.error };
  }

  const user = auth.session.user as { id: string; role?: string | null; permissions?: string[] };
  if (!hasAdminPermission(user, permission)) {
    return {
      error: NextResponse.json(
        { error: `Forbidden. Missing required permission: ${permission}.` },
        { status: 403 }
      ),
    };
  }

  return { session: auth.session };
}
