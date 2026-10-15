import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { PurchasesList } from "./purchases-list";
import { PurchasesListSkeleton } from "./purchases-list-skeleton";

export default function PurchasesPage() {
  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader
        title="Purchases"
        description="Record and review purchases from your suppliers."
      />

      <Suspense fallback={<PurchasesListSkeleton />}>
        <PurchasesList />
      </Suspense>
    </div>
  );
}