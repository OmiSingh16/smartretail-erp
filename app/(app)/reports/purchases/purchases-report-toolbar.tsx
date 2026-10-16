"use client";

import { useTransition } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Download, Printer, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getDatePresets } from "@/lib/utils/print";

interface PurchasesReportToolbarProps {
  onExport: () => void;
  onPrint: () => void;
  exporting?: boolean;
}

const PRESETS = Object.entries(getDatePresets()).map(([key, val]) => ({
  key,
  ...val,
}));

export function PurchasesReportToolbar({
  onExport,
  onPrint,
  exporting,
}: PurchasesReportToolbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const fromDate = searchParams.get("from") ?? "";
  const toDate = searchParams.get("to") ?? "";

  const updateParam = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  };

  const applyPreset = (from: string, to: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("from", from);
    params.set("to", to);
    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  };

  return (
    <div className="clay rounded-2xl p-3 space-y-3 no-print">
      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={fromDate}
            onChange={(e) => updateParam("from", e.target.value)}
            className="clay-subtle h-9 w-[150px] border-0 text-sm tabular-nums px-2.5 rounded-lg outline-none focus:ring-1 focus:ring-primary/40"
            style={{ colorScheme: "dark", color: "#F5EFE0" }}
          />
          <span className="text-xs text-muted-foreground">to</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => updateParam("to", e.target.value)}
            className="clay-subtle h-9 w-[150px] border-0 text-sm tabular-nums px-2.5 rounded-lg outline-none focus:ring-1 focus:ring-primary/40"
            style={{ colorScheme: "dark", color: "#F5EFE0" }}
          />
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {PRESETS.map((p) => {
            const active = fromDate === p.from && toDate === p.to;
            return (
              <button
                key={p.key}
                type="button"
                onClick={() => applyPreset(p.from, p.to)}
                className={cn(
                  "px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "bg-white/5 text-muted-foreground hover:bg-white/10 hover:text-foreground"
                )}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 ml-auto">
          <Button
            variant="outline"
            size="sm"
            onClick={onExport}
            disabled={exporting}
            className="h-9 text-xs border-white/15 !text-ivory hover:!text-ivory hover:bg-white/5 bg-transparent"
          >
            {exporting ? (
              <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5 mr-1.5" />
            )}
            Export CSV
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={onPrint}
            className="h-9 text-xs border-white/15 !text-ivory hover:!text-ivory hover:bg-white/5 bg-transparent"
          >
            <Printer className="h-3.5 w-3.5 mr-1.5" />
            Print
          </Button>
        </div>
      </div>
    </div>
  );
}