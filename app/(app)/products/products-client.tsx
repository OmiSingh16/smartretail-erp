"use client";

import { useState, useEffect } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import {
  listProductsAction,
  toggleProductActiveAction,
  type ProductRow,
  type ProductListResult,
  type CategoryOption,
} from "./actions";
import { ProductsToolbar } from "./products-toolbar";
import { ProductsTable } from "./products-table";
import { ProductFormDialog } from "./product-form-dialog";

interface ProductsClientProps {
  initialProducts: ProductListResult;
  categories: CategoryOption[];
}

export function ProductsClient({
  initialProducts,
  categories,
}: ProductsClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [data, setData] = useState<ProductListResult>(initialProducts);
  const [loading, setLoading] = useState(false);
  const [toggling, setToggling] = useState<ProductRow | null>(null);

  // Form dialog state
  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductRow | null>(null);

  // ────────────────────────────────────────────────────────────
  // REFETCH HELPER — used after toggle/activate and form submit
  // ────────────────────────────────────────────────────────────
  const refetchCurrentPage = async () => {
    const q = searchParams.get("q") ?? "";
    const categoryId = searchParams.get("categoryId") ?? "";
    const status = (searchParams.get("status") as any) ?? "all";
    const stock = (searchParams.get("stock") as any) ?? "all";
    const sort = (searchParams.get("sort") as any) ?? "newest";
    const page = Number(searchParams.get("page") ?? "1");

    const fresh = await listProductsAction({
      q,
      categoryId: categoryId || undefined,
      status,
      stock,
      sort,
      page,
      pageSize: 20,
    });
    if (fresh.success) setData(fresh.data);
  };

  // ────────────────────────────────────────────────────────────
  // EFFECT — refetch when URL params change
  // ────────────────────────────────────────────────────────────
  useEffect(() => {
    const q = searchParams.get("q") ?? "";
    const categoryId = searchParams.get("categoryId") ?? "";
    const status = (searchParams.get("status") as any) ?? "all";
    const stock = (searchParams.get("stock") as any) ?? "all";
    const sort = (searchParams.get("sort") as any) ?? "newest";
    const page = Number(searchParams.get("page") ?? "1");

    // Skip on first render if params are empty (use initial data)
    const isDefault =
      !q &&
      !categoryId &&
      status === "all" &&
      stock === "all" &&
      sort === "newest" &&
      page === 1;
    if (isDefault && data === initialProducts) return;

    let cancelled = false;
    setLoading(true);

    listProductsAction({
      q,
      categoryId: categoryId || undefined,
      status,
      stock,
      sort,
      page,
      pageSize: 20,
    }).then((result) => {
      if (cancelled) return;
      if (result.success) {
        setData(result.data);
      } else {
        toast.error(result.error);
      }
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // ────────────────────────────────────────────────────────────
  // HANDLERS
  // ────────────────────────────────────────────────────────────
  const handleToggleActive = async () => {
    if (!toggling) return;

    const result = await toggleProductActiveAction({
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

    await refetchCurrentPage();
  };

  const gotoPage = (page: number) => {
    const params = new URLSearchParams(searchParams.toString());
    if (page <= 1) params.delete("page");
    else params.set("page", String(page));
    router.push(`${pathname}?${params.toString()}`);
  };

  const handleNewClick = () => {
    setEditingProduct(null);
    setFormOpen(true);
  };

  const handleEdit = (product: ProductRow) => {
    setEditingProduct(product);
    setFormOpen(true);
  };

  // ────────────────────────────────────────────────────────────
  // RENDER
  // ────────────────────────────────────────────────────────────
  const isEmpty = !loading && data.rows.length === 0;
  const hasFilters =
    searchParams.get("q") ||
    searchParams.get("categoryId") ||
    searchParams.get("stock") ||
    searchParams.get("status");

  return (
    <div className="space-y-4">
      <ProductsToolbar
        categories={categories}
        onNewClick={handleNewClick}
        totalCount={data.totalCount}
      />

      {isEmpty && hasFilters ? (
        <div className="clay rounded-2xl">
          <EmptyState
            title="No products match your filters"
            description="Try adjusting the search or filters to find what you're looking for."
          />
        </div>
      ) : (
        <ProductsTable
          products={loading ? [] : data.rows}
          onEdit={handleEdit}
          onToggleActive={setToggling}
        />
      )}

      {/* Pagination */}
      {!loading && data.totalPages > 1 && (
        <div className="flex items-center justify-between px-1">
          <div className="text-xs text-muted-foreground">
            Page {data.page} of {data.totalPages}
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              disabled={data.page <= 1}
              onClick={() => gotoPage(data.page - 1)}
              className="h-8 text-xs hover:bg-white/5"
            >
              <ChevronLeft className="h-3.5 w-3.5 mr-1" />
              Previous
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={data.page >= data.totalPages}
              onClick={() => gotoPage(data.page + 1)}
              className="h-8 text-xs hover:bg-white/5"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5 ml-1" />
            </Button>
          </div>
        </div>
      )}

      {/* Product form dialog */}
      <ProductFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        product={editingProduct}
        categories={categories}
        onSuccess={refetchCurrentPage}
      />

      {/* Confirm toggle */}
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
            ? "The product will be hidden from POS and product forms. Existing sales history is preserved."
            : "The product will become available again for sale and purchase."
        }
        confirmLabel={toggling?.is_active ? "Deactivate" : "Activate"}
        variant={toggling?.is_active ? "destructive" : "default"}
        onConfirm={handleToggleActive}
      />
    </div>
  );
}