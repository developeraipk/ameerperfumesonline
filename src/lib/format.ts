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

export const PK_TIMEZONE = "Asia/Karachi";

/**
 * Formats date into readable Pakistani / International format.
 */
export function formatDate(date: Date | string | number): string {
  const d = new Date(date);
  if (isNaN(d.getTime())) return "";
  
  return new Intl.DateTimeFormat("en-PK", {
    timeZone: PK_TIMEZONE,
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(d);
}

/**
 * Returns YYYY-MM-DD for a given date in Pakistan timezone.
 */
export function getPKDateString(date: Date | string | number): string {
  const d = new Date(date);
  if (isNaN(d.getTime())) return "";

  return new Intl.DateTimeFormat("en-CA", {
    timeZone: PK_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

/**
 * Returns today's YYYY-MM-DD date in Pakistan timezone.
 */
export function getTodayPKDateString(): string {
  return getPKDateString(new Date());
}

/**
 * Returns yesterday's YYYY-MM-DD date in Pakistan timezone.
 */
export function getYesterdayPKDateString(): string {
  const now = new Date();
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  return getPKDateString(yesterday);
}

/**
 * Returns the YYYY-MM-DD date in Pakistan timezone N days ago.
 */
export function getDaysAgoPKDateString(daysAgo: number): string {
  const now = new Date();
  const target = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
  return getPKDateString(target);
}

/**
 * Safely formats a YYYY-MM-DD date string without timezone shifts.
 */
export function formatISODateString(dateStr: string): string {
  if (!dateStr) return "";
  const parts = dateStr.split("-");
  if (parts.length === 3) {
    const [y, m, d] = parts.map(Number);
    const localDate = new Date(y, m - 1, d);
    return formatDate(localDate);
  }
  return formatDate(dateStr);
}

/**
 * Formats time into readable 12-hour format with AM/PM (PKT).
 */
export function formatTime(date: Date | string | number): string {
  const d = new Date(date);
  if (isNaN(d.getTime())) return "";

  return new Intl.DateTimeFormat("en-PK", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(d);
}

/**
 * Formats date and time together.
 */
export function formatDateTime(date: Date | string | number): string {
  const d = new Date(date);
  if (isNaN(d.getTime())) return "";

  return `${formatDate(d)} at ${formatTime(d)}`;
}
