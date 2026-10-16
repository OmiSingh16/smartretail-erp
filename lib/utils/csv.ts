/**
 * Convert an array of objects to CSV string.
 * Handles commas, quotes, and newlines in values.
 */
export function toCSV<T extends Record<string, unknown>>(
  rows: T[],
  columns: Array<{ key: keyof T; label: string }>
): string {
  if (rows.length === 0) {
    return columns.map((c) => escapeCSV(c.label)).join(",");
  }

  const header = columns.map((c) => escapeCSV(c.label)).join(",");

  const body = rows
    .map((row) =>
      columns
        .map((col) => {
          const value = row[col.key];
          if (value === null || value === undefined) return "";
          return escapeCSV(String(value));
        })
        .join(",")
    )
    .join("\n");

  return header + "\n" + body;
}

function escapeCSV(value: string): string {
  if (
    value.includes(",") ||
    value.includes('"') ||
    value.includes("\n") ||
    value.includes("\r")
  ) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/**
 * Trigger a CSV download in the browser.
 * Safe to call from client components.
 */
export function downloadCSV(filename: string, csvContent: string) {
  // Add BOM for Excel to recognize UTF-8
  const BOM = "\uFEFF";
  const blob = new Blob([BOM + csvContent], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Build a filename with date range.
 * Example: buildCSVFilename("sales", "2025-10-01", "2025-10-15")
 *       => "sales-2025-10-01-to-2025-10-15.csv"
 */
export function buildCSVFilename(
  base: string,
  from?: string,
  to?: string
): string {
  const parts = [base];
  if (from) parts.push(from);
  if (to) parts.push("to", to);
  return parts.join("-") + ".csv";
}