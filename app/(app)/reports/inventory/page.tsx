import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { InventoryReportData } from "./inventory-report-data";

export const instant = false;

export default function InventoryReportPage() {
  return (
    <div className="space-y-4 animate-fade-in">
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