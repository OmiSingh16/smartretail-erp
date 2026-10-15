import { connection } from "next/server";
import { AlertCircle } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { listSuppliersAction } from "./actions";
import { SuppliersClient } from "./suppliers-client";

export async function SuppliersList() {
  await connection();

  const result = await listSuppliersAction({
    page: 1,
    pageSize: 20,
    status: "all",
    sort: "newest",
  });

  if (!result.success) {
    return (
      <div className="clay rounded-2xl">
        <EmptyState
          icon={AlertCircle}
          title="Could not load suppliers"
          description={result.error}
        />
      </div>
    );
  }

  return <SuppliersClient initialSuppliers={result.data} />;
}