"use client";

import { useRouter } from "next/navigation";
import { Truck, FileText, AlertCircle, CheckCircle2, Clock } from "lucide-react";
import {
  DataTable,
  type DataTableColumn,
} from "@/components/shared/data-table";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils/currency";
import { formatDate } from "@/lib/utils/date";
import { cn } from "@/lib/utils";
import type { PurchaseRow } from "./actions";

interface PurchasesTableProps {
  purchases: PurchaseRow[];
}

function PaymentStatusBadge({
  status,
}: {
  status: "PAID" | "PARTIAL" | "DUE";
}) {
  if (status === "PAID") {
    return (
      <Badge
        variant="outline"
        className="border-success/30 bg-success/10 text-success font-normal gap-1"
      >
        <CheckCircle2 className="h-3 w-3" />
        Paid
      </Badge>
    );
  }
  if (status === "PARTIAL") {
    return (
      <Badge
        variant="outline"
        className="border-warning/30 bg-warning/10 text-warning font-normal gap-1"
      >
        <Clock className="h-3 w-3" />
        Partial
      </Badge>
    );
  }
  return (
    <Badge
      variant="outline"
      className="border-destructive/30 bg-destructive/10 text-destructive font-normal gap-1"
    >
      <AlertCircle className="h-3 w-3" />
      Due
    </Badge>
  );
}

export function PurchasesTable({ purchases }: PurchasesTableProps) {
  const router = useRouter();

  const columns: DataTableColumn<PurchaseRow>[] = [
    {
      key: "invoice",
      header: "Invoice",
      cell: (row) => (
        <div className="min-w-0">
          <div className="font-medium text-foreground font-mono text-sm truncate">
            {row.invoice_number}
          </div>
          <div className="text-xs text-muted-foreground mt-0.5">
            {formatDate(row.purchase_date)}
          </div>
        </div>
      ),
    },
    {
      key: "supplier",
      header: "Supplier",
      cell: (row) => (
        <span className="text-sm text-foreground truncate block max-w-[220px]">
          {row.supplier_name ?? "—"}
        </span>
      ),
    },
    {
      key: "items",
      header: "Items",
      cell: (row) => (
        <span className="text-sm text-muted-foreground tabular-nums">
          {row.item_count ?? 0}
        </span>
      ),
      headerClassName: "hidden md:table-cell w-20",
      cellClassName: "hidden md:table-cell w-20",
    },
    {
      key: "amount",
      header: "Amount",
      cell: (row) => (
        <div className="flex flex-col gap-0.5">
          <span className="text-sm font-medium tabular-nums text-primary">
            {formatCurrency(row.grand_total)}
          </span>
          {row.due_amount > 0 && (
            <span className="text-xs tabular-nums text-warning">
              Due {formatCurrency(row.due_amount)}
            </span>
          )}
        </div>
      ),
      headerClassName: "w-32",
      cellClassName: "w-32",
    },
    {
      key: "status",
      header: "Payment",
      cell: (row) => <PaymentStatusBadge status={row.payment_status} />,
      headerClassName: "hidden sm:table-cell w-28",
      cellClassName: "hidden sm:table-cell w-28",
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={purchases}
      getRowKey={(row) => row.id}
      onRowClick={(row) => router.push(`/purchases/${row.id}`)}
      emptyState={{
        icon: Truck,
        title: "No purchases yet",
        description:
          "Record your first purchase from a supplier to start tracking stock and payables.",
      }}
    />
  );
}