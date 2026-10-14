/**
 * Format a number as Indian Rupee currency.
 * Returns the full string, e.g. "₹12,680.00"
 */
export function formatCurrency(
  amount: number | string | null | undefined,
  currency = "INR"
): string {
  const value = typeof amount === "string" ? parseFloat(amount) : amount ?? 0;
  if (isNaN(value)) return "₹0.00";

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

/**
 * Split currency into symbol + formatted number.
 * Used to style the symbol differently (e.g. gold accent).
 *
 * Example:
 *   splitCurrency(12680) => { symbol: "₹", value: "12,680.00" }
 */
export function splitCurrency(
  amount: number | string | null | undefined,
  currency = "INR"
): { symbol: string; value: string } {
  const num = typeof amount === "string" ? parseFloat(amount) : amount ?? 0;
  const safe = isNaN(num) ? 0 : num;

  // Get symbol via Intl in a known locale
  const parts = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).formatToParts(safe);

  const symbol = parts.find((p) => p.type === "currency")?.value ?? "₹";
  const value = parts
    .filter((p) => p.type !== "currency")
    .map((p) => p.value)
    .join("")
    .trim();

  return { symbol, value };
}

/**
 * Format with no decimals — useful for large totals, stock numbers, etc.
 */
export function formatCurrencyShort(
  amount: number | string | null | undefined,
  currency = "INR"
): string {
  const value = typeof amount === "string" ? parseFloat(amount) : amount ?? 0;
  if (isNaN(value)) return "₹0";

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

/**
 * Format a plain number with Indian comma grouping.
 * Example: 1234567 => "12,34,567"
 */
export function formatNumber(value: number | string | null | undefined): string {
  const num = typeof value === "string" ? parseFloat(value) : value ?? 0;
  if (isNaN(num)) return "0";
  return new Intl.NumberFormat("en-IN").format(num);
}

/**
 * Compact Indian notation: 1.2L, 45.3K, 2.5Cr
 */
export function formatCompactCurrency(
  amount: number | string | null | undefined
): string {
  const value = typeof amount === "string" ? parseFloat(amount) : amount ?? 0;
  if (isNaN(value)) return "₹0";

  if (Math.abs(value) >= 10000000) {
    return `₹${(value / 10000000).toFixed(2)} Cr`;
  }
  if (Math.abs(value) >= 100000) {
    return `₹${(value / 100000).toFixed(2)} L`;
  }
  if (Math.abs(value) >= 1000) {
    return `₹${(value / 1000).toFixed(1)}K`;
  }
  return formatCurrency(value);
}