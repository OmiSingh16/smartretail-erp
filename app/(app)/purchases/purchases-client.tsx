"use client";

import { useState, useEffect } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import {
  listPurchasesAction,
  type PurchaseListResult,
  type SupplierOption,
} from "./actions";
import { PurchasesToolbar } from "./purchases-toolbar";
import { PurchasesTable } from "./purchases-table";

interface PurchasesClientProps {
  initialPurchases: PurchaseListResult;
  suppliers: SupplierOption[];
}

export function PurchasesClient({
  initialPurchases,
  suppliers,
}: PurchasesClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [data, setData] = useState<PurchaseListResult>(initialPurchases);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const q = searchParams.get("q") ?? "";
    const supplierId = searchParams.get("supplierId") ?? "";
    const status = (searchParams.get("status") as any) ?? "all";
    const fromDate = searchParams.get("fromDate") ?? "";
    const toDate = searchParams.get("toDate") ?? "";
    const page = Number(searchParams.get("page") ?? "1");

    const isDefault =
      !q &&
      !supplierId &&
      status === "all" &&
      !fromDate &&
      !toDate &&
      page === 1;

    if (isDefault && data === initialPurchases) return;

    let cancelled = false;
    setLoading(true);

    listPurchasesAction({
      q,
      supplierId: supplierId || undefined,
      status,
      fromDate,
      toDate,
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

  const gotoPage = (page: number) => {
    const params = new URLSearchParams(searchParams.toString());
    if (page <= 1) params.delete("page");
    else params.set("page", String(page));
    router.push(`${pathname}?${params.toString()}`);
  };

  const isEmpty = !loading && data.rows.length === 0;
  const hasFilters =
    searchParams.get("q") ||
    searchParams.get("supplierId") ||
    searchParams.get("status") ||
    searchParams.get("fromDate") ||
    searchParams.get("toDate");

  return (
    <div className="space-y-4">
      <PurchasesToolbar
        suppliers={suppliers}
        totalCount={data.totalCount}
      />

      {isEmpty && hasFilters ? (
        <div className="clay rounded-2xl">
          <EmptyState
            title="No purchases match your filters"
            description="Try adjusting the search or filters to find what you're looking for."
          />
        </div>
      ) : (
        <PurchasesTable purchases={loading ? [] : data.rows} />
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
    </div>
  );
}