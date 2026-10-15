import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { SuppliersList } from "./suppliers-list";
import { SuppliersListSkeleton } from "./suppliers-list-skeleton";

export default function SuppliersPage() {
  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader
        title="Suppliers"
        description="Manage your suppliers, contacts and payables."
      />

      <Suspense fallback={<SuppliersListSkeleton />}>
        <SuppliersList />
      </Suspense>
    </div>
  );
}