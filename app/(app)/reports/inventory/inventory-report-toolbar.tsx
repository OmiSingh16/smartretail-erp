"use client";

import { Download, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

interface InventoryReportToolbarProps {
  onExport: () => void;
  onPrint: () => void;
  exporting?: boolean;
}

export function InventoryReportToolbar({
  onExport,
  onPrint,
  exporting,
}: InventoryReportToolbarProps) {
  return (
    <div className="clay rounded-2xl p-3 flex items-center justify-end gap-2 no-print">
      <Button
        variant="outline"
        size="sm"
        onClick={onExport}
        disabled={exporting}
        className="h-9 text-xs border-white/15 !text-ivory hover:!text-ivory hover:bg-white/5 bg-transparent"
      >
        <Download className="h-3.5 w-3.5 mr-1.5" />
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
  );
}