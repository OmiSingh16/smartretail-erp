import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { PurchasesReportData } from "./purchases-report-data";
import { BackButton } from "@/components/shared/back-button";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";

export const instant = false;

export default async function PurchasesReportPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const sp = await searchParams;

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Back + Breadcrumb */}
<div className="flex items-center gap-3">
  <BackButton href="/reports" label="Reports" />
  <Breadcrumbs
    items={[
      { label: "Reports", href: "/reports" },
      { label: "Purchase Report" }
    ]}
  />
</div>
      <PageHeader
        title="Purchase Report"
        description="Payables, purchases, and supplier spend."
      />

      <Suspense
        fallback={<div className="clay rounded-2xl h-96 animate-pulse" />}
      >
        <PurchasesReportData
          fromDate={sp.from ?? ""}
          toDate={sp.to ?? ""}
        />
      </Suspense>
    </div>
  );
}