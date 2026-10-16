import { connection } from "next/server";
import { AlertCircle } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { listCategoriesAction } from "./actions";
import { CategoriesClient } from "./categories-client";

export async function CategoriesList() {
  // ⭐ CRITICAL: tells Next.js this component is request-bound.
  // Without this, Supabase's internal Date.now() calls will be
  // flagged during prerender even inside <Suspense>.
  await connection();

  const result = await listCategoriesAction({
  q: "",
  status: "all",
  sort: "name_asc",
  includeInactive: true,
});

  if (!result.success) {
    return (
      <div className="clay rounded-2xl">
        <EmptyState
          icon={AlertCircle}
          title="Could not load categories"
          description={result.error}
        />
      </div>
    );
  }

  return <CategoriesClient initialCategories={result.data} />;
}