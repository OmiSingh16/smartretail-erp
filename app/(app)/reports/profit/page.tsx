import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { ProfitReportData } from "./profit-report-data";

export const instant = false;

export default async function ProfitReportPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const sp = await searchParams;

  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader
        title="Profit Report"
        description="Gross profit, COGS, and per-product margins."
      />

      <Suspense
        fallback={<div className="clay rounded-2xl h-96 animate-pulse" />}
      >
        <ProfitReportData
          fromDate={sp.from ?? ""}
          toDate={sp.to ?? ""}
        />
      </Suspense>
    </div>
  );
}