import { connection } from "next/server";
import { AlertCircle } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import {
  listPurchasesAction,
  listSupplierOptionsAction,
} from "./actions";
import { PurchasesClient } from "./purchases-client";

export async function PurchasesList() {
  await connection();

  const [purchasesResult, suppliersResult] = await Promise.all([
    listPurchasesAction({
      page: 1,
      pageSize: 20,
      status: "all",
    }),
    listSupplierOptionsAction(),
  ]);

  if (!purchasesResult.success) {
    return (
      <div className="clay rounded-2xl">
        <EmptyState
          icon={AlertCircle}
          title="Could not load purchases"
          description={purchasesResult.error}
        />
      </div>
    );
  }

  const suppliers = suppliersResult.success ? suppliersResult.data : [];

  return (
    <PurchasesClient
      initialPurchases={purchasesResult.data}
      suppliers={suppliers}
    />
  );
}