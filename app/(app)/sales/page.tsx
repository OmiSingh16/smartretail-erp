import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { SalesList } from "./sales-list";
import { SalesListSkeleton } from "./sales-list-skeleton";

export default function SalesPage() {
  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader
        title="Sales History"
        description="Browse past sales, invoices and payment status."
      />

      <Suspense fallback={<SalesListSkeleton />}>
        <SalesList />
      </Suspense>
    </div>
  );
}