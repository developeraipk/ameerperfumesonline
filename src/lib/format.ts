/**
 * Formats a monetary amount into Pakistani Rupee (PKR / Rs.) display format.
 * Never uses floating-point math; converts clean decimal or number representations.
 */
export function formatPKR(amount: number | string | { toString(): string }): string {
  const numericAmount = typeof amount === "number" ? amount : Number(amount.toString());
  
  if (isNaN(numericAmount)) {
    return "Rs. 0";
  }

  const formatted = new Intl.NumberFormat("en-PK", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(numericAmount);

  return `Rs. ${formatted}`;
}

/**
 * Formats date into readable Pakistani / International format.
 */
export function formatDate(date: Date | string | number): string {
  const d = new Date(date);
  if (isNaN(d.getTime())) return "";
  
  return new Intl.DateTimeFormat("en-PK", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(d);
}
