import { connection } from "next/server";
import { AlertCircle } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import {
  listProductsAction,
  listCategoryOptionsAction,
} from "./actions";
import { ProductsClient } from "./products-client";

export async function ProductsList() {
  // ⭐ Mark request-bound — prevents Date.now() prerender warnings
  await connection();

  // Parallel fetches
  const [productsResult, categoriesResult] = await Promise.all([
    listProductsAction({
      page: 1,
      pageSize: 20,
      status: "all",
      stock: "all",
      sort: "newest",
    }),
    listCategoryOptionsAction(),
  ]);

  if (!productsResult.success) {
    return (
      <div className="clay rounded-2xl">
        <EmptyState
          icon={AlertCircle}
          title="Could not load products"
          description={productsResult.error}
        />
      </div>
    );
  }

  const categories = categoriesResult.success ? categoriesResult.data : [];

  return (
    <ProductsClient
      initialProducts={productsResult.data}
      categories={categories}
    />
  );
}