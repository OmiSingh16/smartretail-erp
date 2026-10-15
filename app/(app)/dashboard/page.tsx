import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { DashboardList } from "./dashboard-list";
import { DashboardSkeleton } from "./dashboard-skeleton";

export default function DashboardPage() {
  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader
        title="Dashboard"
        description="Overview of your store."
      />

      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardList />
      </Suspense>
    </div>
  );
}