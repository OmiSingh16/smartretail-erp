import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { SuppliersReportData } from "./suppliers-report-data";

export const instant = false;

export default async function SuppliersReportPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const sp = await searchParams;

  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader
        title="Supplier Report"
        description="Purchase volume, payables and supplier insights."
      />

      <Suspense
        fallback={<div className="clay rounded-2xl h-96 animate-pulse" />}
      >
        <SuppliersReportData
          fromDate={sp.from ?? ""}
          toDate={sp.to ?? ""}
        />
      </Suspense>
    </div>
  );
}