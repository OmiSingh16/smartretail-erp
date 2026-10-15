"use client";

import { Pencil, Power, PowerOff, Users, Phone, Mail } from "lucide-react";
import {
  DataTable,
  type DataTableColumn,
} from "@/components/shared/data-table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { CustomerRow } from "./actions";

interface CustomersTableProps {
  customers: CustomerRow[];
  onEdit: (customer: CustomerRow) => void;
  onToggleActive: (customer: CustomerRow) => void;
}

export function CustomersTable({
  customers,
  onEdit,
  onToggleActive,
}: CustomersTableProps) {
  const columns: DataTableColumn<CustomerRow>[] = [
    {
      key: "customer",
      header: "Customer",
      cell: (row) => (
        <div className="min-w-0">
          <div className="font-medium text-foreground truncate">
            {row.name}
          </div>
          <div className="flex items-center gap-3 text-xs text-muted-foreground mt-0.5">
            <span className="inline-flex items-center gap-1">
              <Phone className="h-3 w-3" />
              {row.phone}
            </span>
            {row.email && (
              <span className="hidden md:inline-flex items-center gap-1 truncate">
                <Mail className="h-3 w-3" />
                <span className="truncate max-w-[180px]">{row.email}</span>
              </span>
            )}
          </div>
        </div>
      ),
    },
    {
      key: "gstin",
      header: "GSTIN",
      cell: (row) => (
        <span className="text-xs font-mono text-muted-foreground">
          {row.gstin ?? "—"}
        </span>
      ),
      headerClassName: "hidden lg:table-cell",
      cellClassName: "hidden lg:table-cell",
    },
    {
      key: "address",
      header: "Address",
      cell: (row) => (
        <span className="text-sm text-muted-foreground truncate block max-w-[240px]">
          {row.address ?? "—"}
        </span>
      ),
      headerClassName: "hidden xl:table-cell",
      cellClassName: "hidden xl:table-cell",
    },
    {
      key: "status",
      header: "Status",
      cell: (row) =>
        row.is_active ? (
          <Badge
            variant="outline"
            className="border-success/30 bg-success/10 text-success font-normal"
          >
            Active
          </Badge>
        ) : (
          <Badge
            variant="outline"
            className="border-white/15 bg-white/5 text-muted-foreground font-normal"
          >
            Inactive
          </Badge>
        ),
      headerClassName: "w-24",
      cellClassName: "w-24",
    },
    {
      key: "actions",
      header: "",
      cell: (row) => (
        <div className="flex items-center justify-end gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={(e) => {
              e.stopPropagation();
              onEdit(row);
            }}
            className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-white/5"
            title="Edit"
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={(e) => {
              e.stopPropagation();
              onToggleActive(row);
            }}
            className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-white/5"
            title={row.is_active ? "Deactivate" : "Activate"}
          >
            {row.is_active ? (
              <PowerOff className="h-3.5 w-3.5" />
            ) : (
              <Power className="h-3.5 w-3.5" />
            )}
          </Button>
        </div>
      ),
      headerClassName: "w-24",
      cellClassName: "w-24",
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={customers}
      getRowKey={(row) => row.id}
      emptyState={{
        icon: Users,
        title: "No customers yet",
        description:
          "Add your first customer to start tracking sales and outstanding balances.",
      }}
    />
  );
}