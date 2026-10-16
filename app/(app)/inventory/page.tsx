import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { InventoryData } from "./inventory-data";
import { InventorySkeleton } from "./inventory-skeleton";

export default function InventoryPage() {
  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader
        title="Inventory"
        description="Stock levels and complete transaction history."
      />

      <Suspense fallback={<InventorySkeleton />}>
        <InventoryData />
      </Suspense>
    </div>
  );
}