import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { CategoriesList } from "./categories-list";
import { CategoriesListSkeleton } from "./categories-list-skeleton";

export default function CategoriesPage() {
  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader
        title="Categories"
        description="Organize products into categories."
      />

      <Suspense fallback={<CategoriesListSkeleton />}>
        <CategoriesList />
      </Suspense>
    </div>
  );
}