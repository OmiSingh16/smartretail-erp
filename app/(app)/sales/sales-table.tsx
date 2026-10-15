"use client";

import { useRouter } from "next/navigation";
import {
  Receipt,
  CheckCircle2,
  AlertCircle,
  Clock,
  User,
} from "lucide-react";
import {
  DataTable,
  type DataTableColumn,
} from "@/components/shared/data-table";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils/currency";
import { formatDate } from "@/lib/utils/date";
import type { SaleRow } from "../pos/actions";

interface SalesTableProps {
  sales: SaleRow[];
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

export function SalesTable({ sales }: SalesTableProps) {
  const router = useRouter();

  const columns: DataTableColumn<SaleRow>[] = [
    {
      key: "invoice",
      header: "Invoice",
      cell: (row) => (
        <div className="min-w-0">
          <div className="font-medium text-foreground font-mono text-sm truncate">
            {row.invoice_number}
          </div>
          <div className="text-xs text-muted-foreground mt-0.5">
            {formatDate(row.sale_date)}
          </div>
        </div>
      ),
    },
    {
      key: "customer",
      header: "Customer",
      cell: (row) => (
        <div className="flex items-center gap-2 text-sm">
          {row.customer_id ? (
            <>
              <User className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <span className="text-foreground truncate max-w-[200px]">
                {row.customer_name}
              </span>
            </>
          ) : (
            <span className="text-muted-foreground italic">Walk-in</span>
          )}
        </div>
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
      key: "payment",
      header: "Payment",
      cell: (row) => <PaymentStatusBadge status={row.payment_status} />,
      headerClassName: "hidden sm:table-cell w-28",
      cellClassName: "hidden sm:table-cell w-28",
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={sales}
      getRowKey={(row) => row.id}
      onRowClick={(row) => router.push(`/sales/${row.id}`)}
      emptyState={{
        icon: Receipt,
        title: "No sales yet",
        description:
          "Start billing from the POS to see sales history here.",
      }}
    />
  );
}