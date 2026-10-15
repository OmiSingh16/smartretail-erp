import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { PosData } from "./pos-data";
import { PosSkeleton } from "./pos-skeleton";

export default function PosPage() {
  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader
        title="POS Billing"
        description="Fast billing for walk-in and registered customers."
      />

      <Suspense fallback={<PosSkeleton />}>
        <PosData />
      </Suspense>
    </div>
  );
}