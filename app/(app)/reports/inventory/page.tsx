import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { InventoryReportData } from "./inventory-report-data";
import { BackButton } from "@/components/shared/back-button";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";

export const instant = false;

export default function InventoryReportPage() {
  return (
    <div className="space-y-4 animate-fade-in">
      {/* Back + Breadcrumb */}
<div className="flex items-center gap-3">
  <BackButton href="/reports" label="Reports" />
  <Breadcrumbs
    items={[
      { label: "Reports", href: "/reports" },
      { label: "Inventory Report" }
    ]}
  />
</div>
      <PageHeader
        title="Inventory Report"
        description="Stock value, low stock alerts, and reorder insights."
      />

      <Suspense
        fallback={<div className="clay rounded-2xl h-96 animate-pulse" />}
      >
        <InventoryReportData />
      </Suspense>
    </div>
  );
}