import { DashboardListSkeleton } from "./_components/dashboard-list-skeleton";

export default function DashboardLoading() {
  return <DashboardListSkeleton columns={6} statCards={4} />;
}
