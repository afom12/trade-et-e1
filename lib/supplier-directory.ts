/**
 * Directory membership is based on verification, not on who created the
 * company or whether it currently owns a seller subscription.
 */
export function buildPublicSupplierWhere({
  businessTrack,
  search,
}: {
  businessTrack: "international_b2b" | "local_ecommerce";
  search?: string;
}) {
  return {
    businessTrack,
    status: "VERIFIED" as const,
    ...(search
      ? { displayName: { contains: search, mode: "insensitive" as const } }
      : {}),
  };
}
