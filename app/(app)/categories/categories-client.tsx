"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Plus, Pencil, Power, PowerOff, FolderTree } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DataTable,
  type DataTableColumn,
} from "@/components/shared/data-table";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import {
  toggleCategoryActiveAction,
  listCategoriesAction,
  type CategoryRow,
} from "./actions";
import { CategoryFormDialog } from "./category-form-dialog";
import { CategoriesToolbar } from "./categories-toolbar";

interface CategoriesClientProps {
  initialCategories: CategoryRow[];
}

export function CategoriesClient({ initialCategories }: CategoriesClientProps) {
  const searchParams = useSearchParams();

  const [rows, setRows] = useState<CategoryRow[]>(initialCategories);
  const [loading, setLoading] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryRow | null>(null);
  const [toggling, setToggling] = useState<CategoryRow | null>(null);

  // ── Refetch on URL change ──
  useEffect(() => {
    const q = searchParams.get("q") ?? "";
    const status = (searchParams.get("status") as any) ?? "all";
    const sort = (searchParams.get("sort") as any) ?? "name_asc";

    const isDefault = !q && status === "all" && sort === "name_asc";
    if (isDefault && rows === initialCategories) return;

    let cancelled = false;
    setLoading(true);

    listCategoriesAction({
      q,
      status,
      sort,
      includeInactive: true,
    }).then((result) => {
      if (cancelled) return;
      if (result.success) setRows(result.data);
      else toast.error(result.error);
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const refetch = async () => {
    const q = searchParams.get("q") ?? "";
    const status = (searchParams.get("status") as any) ?? "all";
    const sort = (searchParams.get("sort") as any) ?? "name_asc";

    const fresh = await listCategoriesAction({
      q,
      status,
      sort,
      includeInactive: true,
    });
    if (fresh.success) setRows(fresh.data);
  };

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

    await refetch();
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

  const isEmpty = !loading && rows.length === 0;
  const hasFilters =
    searchParams.get("q") ||
    searchParams.get("status") ||
    searchParams.get("sort");

  return (
    <>
      <CategoriesToolbar onNewClick={handleNew} totalCount={rows.length} />

      {isEmpty && hasFilters ? (
        <div className="clay rounded-2xl">
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <FolderTree className="h-12 w-12 text-muted-foreground/50 mb-3" />
            <p className="text-sm font-medium text-foreground">
              No categories match your filters
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Try adjusting the search or filters.
            </p>
          </div>
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={loading ? [] : rows}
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
      )}

      <CategoryFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        category={editing}
        onSuccess={refetch}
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