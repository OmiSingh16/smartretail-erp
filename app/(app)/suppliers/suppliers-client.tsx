"use client";

import { useState, useEffect } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import {
  listSuppliersAction,
  toggleSupplierActiveAction,
  type SupplierRow,
  type SupplierListResult,
} from "./actions";
import { SuppliersToolbar } from "./suppliers-toolbar";
import { SuppliersTable } from "./suppliers-table";
import { SupplierFormDialog } from "./supplier-form-dialog";

interface SuppliersClientProps {
  initialSuppliers: SupplierListResult;
}

export function SuppliersClient({ initialSuppliers }: SuppliersClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [data, setData] = useState<SupplierListResult>(initialSuppliers);
  const [loading, setLoading] = useState(false);
  const [toggling, setToggling] = useState<SupplierRow | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<SupplierRow | null>(
    null
  );

  const refetchCurrentPage = async () => {
    const q = searchParams.get("q") ?? "";
    const status = (searchParams.get("status") as any) ?? "all";
    const sort = (searchParams.get("sort") as any) ?? "newest";
    const page = Number(searchParams.get("page") ?? "1");

    const fresh = await listSuppliersAction({
      q,
      status,
      sort,
      page,
      pageSize: 20,
    });
    if (fresh.success) setData(fresh.data);
  };

  useEffect(() => {
    const q = searchParams.get("q") ?? "";
    const status = (searchParams.get("status") as any) ?? "all";
    const sort = (searchParams.get("sort") as any) ?? "newest";
    const page = Number(searchParams.get("page") ?? "1");

    const isDefault =
      !q && status === "all" && sort === "newest" && page === 1;
    if (isDefault && data === initialSuppliers) return;

    let cancelled = false;
    setLoading(true);

    listSuppliersAction({ q, status, sort, page, pageSize: 20 }).then(
      (result) => {
        if (cancelled) return;
        if (result.success) {
          setData(result.data);
        } else {
          toast.error(result.error);
        }
        setLoading(false);
      }
    );

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const handleToggleActive = async () => {
    if (!toggling) return;

    const result = await toggleSupplierActiveAction({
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
    setEditingSupplier(null);
    setFormOpen(true);
  };

  const handleEdit = (supplier: SupplierRow) => {
    setEditingSupplier(supplier);
    setFormOpen(true);
  };

  const isEmpty = !loading && data.rows.length === 0;
  const hasFilters =
    searchParams.get("q") ||
    searchParams.get("status") ||
    searchParams.get("sort");

  return (
    <div className="space-y-4">
      <SuppliersToolbar
        onNewClick={handleNewClick}
        totalCount={data.totalCount}
      />

      {isEmpty && hasFilters ? (
        <div className="clay rounded-2xl">
          <EmptyState
            title="No suppliers match your filters"
            description="Try adjusting the search or filters to find what you're looking for."
          />
        </div>
      ) : (
        <SuppliersTable
          suppliers={loading ? [] : data.rows}
          onEdit={handleEdit}
          onToggleActive={setToggling}
        />
      )}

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

      <SupplierFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        supplier={editingSupplier}
        onSuccess={refetchCurrentPage}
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
            ? "The supplier will be hidden from purchase forms. Existing purchase history is preserved."
            : "The supplier will become available again in purchase forms."
        }
        confirmLabel={toggling?.is_active ? "Deactivate" : "Activate"}
        variant={toggling?.is_active ? "destructive" : "default"}
        onConfirm={handleToggleActive}
      />
    </div>
  );
}