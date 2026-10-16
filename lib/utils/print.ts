/**
 * Trigger browser print dialog.
 * Safe to call from client components.
 */
export function printPage() {
  if (typeof window !== "undefined") {
    window.print();
  }
}

/**
 * Get date range presets for report filters.
 */
export function getDatePresets() {
  const now = new Date();
  const today = toISODate(now);

  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);

  const last30 = new Date(now);
  last30.setDate(last30.getDate() - 30);

  const last90 = new Date(now);
  last90.setDate(last90.getDate() - 90);

  const startOfYear = new Date(now.getFullYear(), 0, 1);

  return {
    today: { from: today, to: today, label: "Today" },
    last7: {
      from: toISODate(new Date(now.getTime() - 6 * 86400000)),
      to: today,
      label: "Last 7 days",
    },
    last30: { from: toISODate(last30), to: today, label: "Last 30 days" },
    last90: { from: toISODate(last90), to: today, label: "Last 90 days" },
    thisMonth: {
      from: toISODate(startOfMonth),
      to: today,
      label: "This month",
    },
    lastMonth: {
      from: toISODate(startOfLastMonth),
      to: toISODate(endOfLastMonth),
      label: "Last month",
    },
    thisYear: { from: toISODate(startOfYear), to: today, label: "This year" },
  };
}

function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}