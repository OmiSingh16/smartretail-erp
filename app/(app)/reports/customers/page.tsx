import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { CustomersReportData } from "./customers-report-data";
import { BackButton } from "@/components/shared/back-button";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";

export const instant = false;

export default async function CustomersReportPage({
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
            { label: "Customer Report" }
          ]}
        />
      </div>
      <PageHeader
        title="Customer Report"
        description="Top customers, revenue and outstanding balances."
      />

      <Suspense
        fallback={<div className="clay rounded-2xl h-96 animate-pulse" />}
      >
        <CustomersReportData
          fromDate={sp.from ?? ""}
          toDate={sp.to ?? ""}
        />
      </Suspense>
    </div>
  );
}