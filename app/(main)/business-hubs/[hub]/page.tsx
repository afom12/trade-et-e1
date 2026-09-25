import { notFound } from "next/navigation";
import { BusinessHubRouting } from "@/features/business-hubs/business-hub-routing";
import { businessHubConfigs, getBusinessHub } from "@/features/business-hubs/hub-config";

export function generateStaticParams() {
  return businessHubConfigs.map((hub) => ({ hub: hub.slug }));
}

export default async function BusinessHubPage({ params }: { params: Promise<{ hub: string }> }) {
  const { hub: slug } = await params;
  const hub = getBusinessHub(slug);
  if (!hub) notFound();
  return <BusinessHubRouting hub={hub} />;
}
