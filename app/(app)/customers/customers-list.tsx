import { connection } from "next/server";
import { AlertCircle } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { listCustomersAction } from "./actions";
import { CustomersClient } from "./customers-client";

export async function CustomersList() {
  // ⭐ Force request-time rendering
  await connection();

  const result = await listCustomersAction({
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
          title="Could not load customers"
          description={result.error}
        />
      </div>
    );
  }

  return <CustomersClient initialCustomers={result.data} />;
}