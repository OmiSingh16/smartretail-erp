"use client";

import { useState } from "react";
import { Plus, Pencil, Power, PowerOff, FolderTree } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DataTable,
  type DataTableColumn,
} from "@/components/shared/data-table";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { toggleCategoryActiveAction, type CategoryRow } from "./actions";
import { CategoryFormDialog } from "./category-form-dialog";

interface CategoriesClientProps {
  initialCategories: CategoryRow[];
}

export function CategoriesClient({ initialCategories }: CategoriesClientProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryRow | null>(null);
  const [toggling, setToggling] = useState<CategoryRow | null>(null);

  const handleNew = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const handleEdit = (category: CategoryRow) => {
    setEditing(category);
    setFormOpen(true);
  };

  const handleToggleActive = async () => {
    if (!toggling) return;

    const result = await toggleCategoryActiveAction({
      id: toggling.id,
      isActive: !toggling.is_active,
    });

    if (!result.success) {
      toast.error(result.error);
      return;
    }

    toast.success(
      result.data.is_active
        ? `"${result.data.name}" activated`
        : `"${result.data.name}" deactivated`
    );
  };

  const columns: DataTableColumn<CategoryRow>[] = [
    {
      key: "name",
      header: "Category",
      cell: (row) => (
        <div>
          <div className="font-medium text-foreground">{row.name}</div>
          {row.description && (
            <div className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
              {row.description}
            </div>
          )}
        </div>
      ),
    },
    {
      key: "products",
      header: "Products",
      cell: (row) => (
        <span className="tabular-nums text-muted-foreground">
          {row.product_count ?? 0}
        </span>
      ),
      headerClassName: "w-24",
      cellClassName: "w-24",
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
      headerClassName: "w-28",
      cellClassName: "w-28",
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
              handleEdit(row);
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
              setToggling(row);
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
    <>
      {/* Toolbar — always visible when categories exist */}
      {initialCategories.length > 0 && (
        <div className="clay rounded-2xl p-3 flex items-center justify-between gap-3 mb-4">
          <span className="text-xs text-muted-foreground">
            {initialCategories.length} categor
            {initialCategories.length === 1 ? "y" : "ies"}
          </span>
          <Button onClick={handleNew} size="sm" className="glow-gold-sm h-9">
            <Plus className="h-4 w-4 mr-1.5" />
            New category
          </Button>
        </div>
      )}

      <DataTable
        columns={columns}
        data={initialCategories}
        getRowKey={(row) => row.id}
        emptyState={{
          icon: FolderTree,
          title: "No categories yet",
          description:
            "Create categories to organize your products. Examples: Televisions, Refrigerators, Mobiles.",
          action: (
            <Button onClick={handleNew} className="glow-gold-sm">
              <Plus className="h-4 w-4 mr-2" />
              Add category
            </Button>
          ),
        }}
      />

      <CategoryFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        category={editing}
      />

      <ConfirmDialog
        open={!!toggling}
        onOpenChange={(open) => !open && setToggling(null)}
        title={
          toggling?.is_active
            ? `Deactivate "${toggling.name}"?`
            : `Activate "${toggling?.name}"?`
        }
        description={
          toggling?.is_active
            ? "The category will be hidden from new products. Existing products keep their category."
            : "The category will become available again in product forms."
        }
        confirmLabel={toggling?.is_active ? "Deactivate" : "Activate"}
        variant={toggling?.is_active ? "destructive" : "default"}
        onConfirm={handleToggleActive}
      />
    </>
  );
}