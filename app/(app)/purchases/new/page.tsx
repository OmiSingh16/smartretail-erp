import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { NewPurchaseData } from "./new-purchase-data";
import { PurchaseFormSkeleton } from "./purchase-form-skeleton";

export default function NewPurchasePage() {
  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader
        title="New Purchase"
        description="Record stock purchased from a supplier."
      />

      <Suspense fallback={<PurchaseFormSkeleton />}>
        <NewPurchaseData />
      </Suspense>
    </div>
  );
}