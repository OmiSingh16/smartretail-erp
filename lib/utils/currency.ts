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

export function formatNumber(value: number | string | null | undefined): string {
  const num = typeof value === "string" ? parseFloat(value) : value ?? 0;
  if (isNaN(num)) return "0";
  return new Intl.NumberFormat("en-IN").format(num);
}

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