"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Search, X, Plus, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { SupplierOption } from "./actions";

interface PurchasesToolbarProps {
  suppliers: SupplierOption[];
  totalCount: number;
}

const STATUS_OPTIONS = [
  { value: "all", label: "All payments" },
  { value: "paid", label: "Paid" },
  { value: "partial", label: "Partial" },
  { value: "due", label: "Due" },
];

export function PurchasesToolbar({
  suppliers,
  totalCount,
}: PurchasesToolbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const [search, setSearch] = useState(searchParams.get("q") ?? "");

  useEffect(() => {
    const currentQ = searchParams.get("q") ?? "";
    if (search === currentQ) return;

    const timer = setTimeout(() => {
      updateParam("q", search || null);
    }, 350);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const updateParam = (key: string, value: string | null) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value === null || value === "" || value === "all") {
      params.delete(key);
    } else {
      params.set(key, value);
    }
    if (key !== "page") params.delete("page");

    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  };

  const clearSearch = () => {
    setSearch("");
    updateParam("q", null);
  };

  const hasFilters =
    search ||
    searchParams.get("supplierId") ||
    searchParams.get("status") ||
    searchParams.get("fromDate") ||
    searchParams.get("toDate");

  return (
    <div className="clay rounded-2xl p-3 flex flex-col xl:flex-row xl:items-center gap-3">
      {/* Search */}
      <div className="relative flex-1 xl:max-w-xs">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground z-10 pointer-events-none" />
        <Input
          placeholder="Search invoice..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="clay-subtle h-9 pl-9 pr-9 border-0 focus-visible:ring-1 focus-visible:ring-primary/40 focus-visible:ring-offset-0 text-sm"
        />
        {search && (
          <button
            onClick={clearSearch}
            className="absolute right-2 top-1/2 -translate-y-1/2 h-6 w-6 rounded-md hover:bg-white/10 flex items-center justify-center transition-colors z-10"
            type="button"
          >
            <X className="h-3.5 w-3.5 text-muted-foreground" />
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2 flex-wrap">
        {/* Supplier */}
        <Select
          value={searchParams.get("supplierId") ?? "all"}
          onValueChange={(v) => updateParam("supplierId", v)}
        >
          <SelectTrigger className="clay-subtle h-9 w-[160px] border-0 text-sm">
            <SelectValue placeholder="Supplier" />
          </SelectTrigger>
          <SelectContent className="clay-strong border-white/10 max-h-[300px]">
            <SelectItem value="all">All suppliers</SelectItem>
            {suppliers.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {s.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Payment status */}
        <Select
          value={searchParams.get("status") ?? "all"}
          onValueChange={(v) => updateParam("status", v)}
        >
          <SelectTrigger className="clay-subtle h-9 w-[140px] border-0 text-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="clay-strong border-white/10">
            {STATUS_OPTIONS.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Date range — from */}
        <Input
          type="date"
          value={searchParams.get("fromDate") ?? ""}
          onChange={(e) => updateParam("fromDate", e.target.value || null)}
          placeholder="From"
          className="clay-subtle h-9 w-[140px] border-0 text-sm tabular-nums"
        />

        {/* Date range — to */}
        <Input
          type="date"
          value={searchParams.get("toDate") ?? ""}
          onChange={(e) => updateParam("toDate", e.target.value || null)}
          placeholder="To"
          className="clay-subtle h-9 w-[140px] border-0 text-sm tabular-nums"
        />

        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSearch("");
              startTransition(() => {
                router.push(pathname);
              });
            }}
            className="h-9 text-xs text-muted-foreground hover:text-foreground hover:bg-white/5"
          >
            Clear
          </Button>
        )}
      </div>

      {/* Right side */}
      <div className="flex items-center gap-2 ml-auto">
        <span className="text-xs text-muted-foreground whitespace-nowrap">
          {isPending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin inline" />
          ) : (
            `${totalCount} purchase${totalCount === 1 ? "" : "s"}`
          )}
        </span>

        <Button
          onClick={() => router.push("/purchases/new")}
          size="sm"
          className={cn("h-9 glow-gold-sm", isPending && "opacity-60")}
        >
          <Plus className="h-4 w-4 mr-1.5" />
          New purchase
        </Button>
      </div>
    </div>
  );
}