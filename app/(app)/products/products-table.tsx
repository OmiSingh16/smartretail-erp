"use client";

import { Pencil, Power, PowerOff, Package } from "lucide-react";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils/currency";
import type { ProductRow } from "./actions";

interface ProductsTableProps {
  products: ProductRow[];
  onEdit: (product: ProductRow) => void;
  onToggleActive: (product: ProductRow) => void;
}

function stockStatus(product: ProductRow): {
  label: string;
  className: string;
} {
  if (product.current_stock === 0) {
    return {
      label: "Out of stock",
      className: "border-destructive/30 bg-destructive/10 text-destructive",
    };
  }
  if (product.current_stock <= product.minimum_stock) {
    return {
      label: "Low stock",
      className: "border-warning/30 bg-warning/10 text-warning",
    };
  }
  return {
    label: "In stock",
    className: "border-success/30 bg-success/10 text-success",
  };
}

export function ProductsTable({
  products,
  onEdit,
  onToggleActive,
}: ProductsTableProps) {
  const columns: DataTableColumn<ProductRow>[] = [
    {
      key: "product",
      header: "Product",
      cell: (row) => (
        <div className="min-w-0">
          <div className="font-medium text-foreground truncate">{row.name}</div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
            <span className="font-mono">{row.sku}</span>
            {row.brand && (
              <>
                <span>·</span>
                <span className="truncate">{row.brand}</span>
              </>
            )}
          </div>
        </div>
      ),
    },
    {
      key: "category",
      header: "Category",
      cell: (row) => (
        <span className="text-sm text-muted-foreground">
          {row.category_name ?? "—"}
        </span>
      ),
      headerClassName: "hidden md:table-cell",
      cellClassName: "hidden md:table-cell",
    },
    {
      key: "prices",
      header: "Pricing",
      cell: (row) => (
        <div className="flex flex-col gap-0.5 text-sm">
          <span className="text-foreground tabular-nums">
            {formatCurrency(row.selling_price)}
          </span>
          <span className="text-xs text-muted-foreground tabular-nums">
            cost {formatCurrency(row.purchase_price)}
          </span>
        </div>
      ),
      headerClassName: "hidden sm:table-cell",
      cellClassName: "hidden sm:table-cell",
    },
    {
      key: "stock",
      header: "Stock",
      cell: (row) => {
        const status = stockStatus(row);
        return (
          <div className="flex items-center gap-2">
            <span className="tabular-nums text-sm text-foreground min-w-[2ch]">
              {row.current_stock}
            </span>
            <Badge
              variant="outline"
              className={`text-[10px] font-normal px-1.5 py-0 h-5 ${status.className}`}
            >
              {status.label}
            </Badge>
          </div>
        );
      },
      headerClassName: "hidden lg:table-cell",
      cellClassName: "hidden lg:table-cell",
    },
    {
      key: "gst",
      header: "GST",
      cell: (row) => (
        <span className="tabular-nums text-sm text-muted-foreground">
          {row.gst_percentage}%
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
      data={products}
      getRowKey={(row) => row.id}
      emptyState={{
        icon: Package,
        title: "No products yet",
        description:
          "Add your first product to start managing inventory.",
      }}
    />
  );
}