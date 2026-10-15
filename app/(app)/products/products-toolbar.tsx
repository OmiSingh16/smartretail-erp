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
import type { CategoryOption } from "./actions";

interface ProductsToolbarProps {
  categories: CategoryOption[];
  onNewClick: () => void;
  totalCount: number;
}

const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "name_asc", label: "Name (A→Z)" },
  { value: "name_desc", label: "Name (Z→A)" },
  { value: "price_asc", label: "Price (low→high)" },
  { value: "price_desc", label: "Price (high→low)" },
  { value: "stock_asc", label: "Stock (low→high)" },
  { value: "stock_desc", label: "Stock (high→low)" },
];

const STOCK_OPTIONS = [
  { value: "all", label: "All stock" },
  { value: "in_stock", label: "In stock" },
  { value: "low_stock", label: "Low stock" },
  { value: "out_of_stock", label: "Out of stock" },
];

const STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];

export function ProductsToolbar({
  categories,
  onNewClick,
  totalCount,
}: ProductsToolbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const [search, setSearch] = useState(searchParams.get("q") ?? "");

  // Debounced search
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
    // Reset page on filter change (except page change itself)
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
    searchParams.get("categoryId") ||
    searchParams.get("stock") ||
    searchParams.get("status");

  return (
    <div className="clay rounded-2xl p-3 flex flex-col lg:flex-row lg:items-center gap-3">
      {/* Search */}
      <div className="relative flex-1 lg:max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground z-10 pointer-events-none" />
        <Input
          placeholder="Search name, SKU, barcode, brand..."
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
        {/* Category */}
        <Select
          value={searchParams.get("categoryId") ?? "all"}
          onValueChange={(v) => updateParam("categoryId", v)}
        >
          <SelectTrigger className="clay-subtle h-9 w-[150px] border-0 text-sm">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent className="clay-strong border-white/10">
            <SelectItem value="all">All categories</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Stock */}
        <Select
          value={searchParams.get("stock") ?? "all"}
          onValueChange={(v) => updateParam("stock", v)}
        >
          <SelectTrigger className="clay-subtle h-9 w-[130px] border-0 text-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="clay-strong border-white/10">
            {STOCK_OPTIONS.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Status */}
        <Select
          value={searchParams.get("status") ?? "all"}
          onValueChange={(v) => updateParam("status", v)}
        >
          <SelectTrigger className="clay-subtle h-9 w-[130px] border-0 text-sm">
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

        {/* Sort */}
        <Select
          value={searchParams.get("sort") ?? "newest"}
          onValueChange={(v) => updateParam("sort", v)}
        >
          <SelectTrigger className="clay-subtle h-9 w-[160px] border-0 text-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="clay-strong border-white/10">
            {SORT_OPTIONS.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Clear filters */}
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

      {/* Right side: count + New button */}
      <div className="flex items-center gap-2 ml-auto">
        <span className="text-xs text-muted-foreground whitespace-nowrap">
          {isPending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin inline" />
          ) : (
            `${totalCount} item${totalCount === 1 ? "" : "s"}`
          )}
        </span>

        <Button
          onClick={onNewClick}
          size="sm"
          className={cn("h-9 glow-gold-sm", isPending && "opacity-60")}
        >
          <Plus className="h-4 w-4 mr-1.5" />
          New product
        </Button>
      </div>
    </div>
  );
}