import { Suspense } from "react";
import { PackageManager } from "@/features/package-manager/package-manager";

export const metadata = { title: "Package Manager | TradeEthiopia Admin" };

export default function PackageManagerPage() {
  // The dashboard layout enforces admin authentication on the server.
  // Suspense is required because PackageManager reads the `?tab=` search param.
  return <Suspense><PackageManager /></Suspense>;
}
