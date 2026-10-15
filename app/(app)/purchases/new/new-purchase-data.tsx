import { connection } from "next/server";
import Link from "next/link";
import { AlertCircle, Truck } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { ClayCard } from "@/components/shared/clay-card";
import {
  listProductOptionsAction,
  listSupplierOptionsAction,
} from "../actions";
import { PurchaseForm } from "./purchase-form";

export async function NewPurchaseData() {
  await connection();

  const [suppliersResult, productsResult] = await Promise.all([
    listSupplierOptionsAction(),
    listProductOptionsAction(),
  ]);

  if (!suppliersResult.success || !productsResult.success) {
    return (
      <div className="clay rounded-2xl">
        <EmptyState
          icon={AlertCircle}
          title="Could not load purchase data"
          description={
            suppliersResult.success
              ? productsResult.success
                ? "Unknown error"
                : productsResult.error
              : suppliersResult.error
          }
        />
      </div>
    );
  }

  const suppliers = suppliersResult.data;
  const products = productsResult.data;

  // Guard: no suppliers
  if (suppliers.length === 0) {
    return (
      <ClayCard padding="lg" className="text-center">
        <div className="h-14 w-14 rounded-2xl bg-primary/15 border border-primary/25 flex items-center justify-center mx-auto mb-4">
          <Truck className="h-6 w-6 text-primary" />
        </div>
        <h3 className="text-base font-semibold text-foreground mb-1">
          Add a supplier first
        </h3>
        <p className="text-sm text-muted-foreground mb-5 max-w-md mx-auto">
          You need at least one supplier to create a purchase. Add a supplier,
          then come back here.
        </p>
        <Link
          href="/suppliers"
          className="glow-gold-sm inline-flex items-center justify-center rounded-lg bg-primary px-4 h-10 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
        >
          Go to suppliers
        </Link>
      </ClayCard>
    );
  }

  // Guard: no products
  if (products.length === 0) {
    return (
      <ClayCard padding="lg" className="text-center">
        <div className="h-14 w-14 rounded-2xl bg-primary/15 border border-primary/25 flex items-center justify-center mx-auto mb-4">
          <AlertCircle className="h-6 w-6 text-primary" />
        </div>
        <h3 className="text-base font-semibold text-foreground mb-1">
          Add a product first
        </h3>
        <p className="text-sm text-muted-foreground mb-5 max-w-md mx-auto">
          You need at least one product to create a purchase.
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

  return <PurchaseForm suppliers={suppliers} products={products} />;
}