import { redirect } from "next/navigation";

export default async function LegacyB2BListingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`/marketplace/b2b/product/${encodeURIComponent(id)}`);
}
