import { connection } from "next/server";
import { AlertCircle, Package, Users } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/shared/empty-state";
import { ClayCard } from "@/components/shared/clay-card";
import {
  listCustomerOptionsAction,
  listProductsForPOSAction,
  listCategoryFiltersAction,
} from "./actions";
import { PosClient } from "./pos-client";

export async function PosData() {
  await connection();

  const [productsResult, customersResult, categoriesResult] = await Promise.all(
    [
      listProductsForPOSAction(),
      listCustomerOptionsAction(),
      listCategoryFiltersAction(),
    ]
  );

  if (!productsResult.success) {
    return (
      <div className="clay rounded-2xl">
        <EmptyState
          icon={AlertCircle}
          title="Could not load POS"
          description={productsResult.error}
        />
      </div>
    );
  }

  const products = productsResult.data;
  const customers = customersResult.success ? customersResult.data : [];
  const categories = categoriesResult.success ? categoriesResult.data : [];

  if (products.length === 0) {
    return (
      <ClayCard padding="lg" className="text-center">
        <div className="h-14 w-14 rounded-2xl bg-primary/15 border border-primary/25 flex items-center justify-center mx-auto mb-4">
          <Package className="h-6 w-6 text-primary" />
        </div>
        <h3 className="text-base font-semibold text-foreground mb-1">
          No products yet
        </h3>
        <p className="text-sm text-muted-foreground mb-5 max-w-md mx-auto">
          Add products to start billing. POS needs at least one active product.
        </p>
        <Link
          href="/products"
          className="glow-gold-sm inline-flex items-center justify-center rounded-lg bg-primary px-4 h-10 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
        >
          Go to products
        </Link>
      </ClayCard>
    );
  }

  return (
    <PosClient
      products={products}
      customers={customers}
      categories={categories}
    />
  );
}