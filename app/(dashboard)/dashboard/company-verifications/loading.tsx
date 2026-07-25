import { DashboardListSkeleton } from "../_components/dashboard-list-skeleton";

export default function Loading() {
  return <DashboardListSkeleton columns={9} statCards={5} />;
}
