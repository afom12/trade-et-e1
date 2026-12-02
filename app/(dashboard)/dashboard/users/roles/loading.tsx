import { DashboardListSkeleton } from "../../_components/dashboard-list-skeleton";

export default function Loading() {
  return <DashboardListSkeleton columns={4} statCards={4} />;
}
