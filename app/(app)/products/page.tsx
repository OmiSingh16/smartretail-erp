import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { ProductsList } from "./products-list";
import { ProductsListSkeleton } from "./products-list-skeleton";

export default function ProductsPage() {
  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader
        title="Products"
        description="Manage your product catalog, pricing and stock."
      />

      <Suspense fallback={<ProductsListSkeleton />}>
        <ProductsList />
      </Suspense>
    </div>
  );
}