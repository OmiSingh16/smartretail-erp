import { connection } from "next/server";
import { AlertCircle } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import {
  getStockLevelsAction,
  getTransactionHistoryAction,
} from "./inventory-actions";
import { InventoryTabs } from "./inventory-tabs";

export async function InventoryData() {
  await connection();

  const [stockResult, txnResult] = await Promise.all([
    getStockLevelsAction({}),
    getTransactionHistoryAction({ page: 1, pageSize: 100, type: "all" }),
  ]);

  if (!stockResult.success) {
    return (
      <div className="clay rounded-2xl">
        <EmptyState
          icon={AlertCircle}
          title="Could not load inventory"
          description={stockResult.error}
        />
      </div>
    );
  }

  const transactions = txnResult.success ? txnResult.data.rows : [];

  return (
    <InventoryTabs
      stockRows={stockResult.data}
      transactionRows={transactions}
    />
  );
}