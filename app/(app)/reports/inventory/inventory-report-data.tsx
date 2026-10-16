import { connection } from "next/server";
import { AlertCircle } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { getInventoryReportAction } from "../actions";
import { InventoryReportClient } from "./inventory-report-client";

export async function InventoryReportData() {
  await connection();

  const result = await getInventoryReportAction();

  if (!result.success) {
    return (
      <div className="clay rounded-2xl">
        <EmptyState
          icon={AlertCircle}
          title="Could not load inventory report"
          description={result.error}
        />
      </div>
    );
  }

  return <InventoryReportClient initialData={result.data} />;
}