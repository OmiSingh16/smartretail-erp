import { connection } from "next/server";
import { AlertCircle } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import {
  listSalesAction,
  listCustomerOptionsAction,
} from "../pos/actions";
import { SalesClient } from "./sales-client";

export async function SalesList() {
  await connection();

  const [salesResult, customersResult] = await Promise.all([
    listSalesAction({
      page: 1,
      pageSize: 20,
      status: "all",
    }),
    listCustomerOptionsAction(),
  ]);

  if (!salesResult.success) {
    return (
      <div className="clay rounded-2xl">
        <EmptyState
          icon={AlertCircle}
          title="Could not load sales"
          description={salesResult.error}
        />
      </div>
    );
  }

  const customers = customersResult.success ? customersResult.data : [];

  return (
    <SalesClient
      initialSales={salesResult.data}
      customers={customers}
    />
  );
}