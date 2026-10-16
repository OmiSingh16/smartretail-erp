import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { SalesReportData } from "./sales-report-data";

export const instant = false;

export default async function SalesReportPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const sp = await searchParams;

  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader
        title="Sales Report"
        description="Revenue, invoices, and outstanding receivables."
      />

      <Suspense
        fallback={<div className="clay rounded-2xl h-96 animate-pulse" />}
      >
        <SalesReportData
          fromDate={sp.from ?? ""}
          toDate={sp.to ?? ""}
        />
      </Suspense>
    </div>
  );
}